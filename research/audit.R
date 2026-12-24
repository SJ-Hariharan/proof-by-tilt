# Recompute the descriptive statistics with base R. No participant record is
# copied into the app or the repository. Optional first argument = local .rda.
args <- commandArgs(trailingOnly = TRUE)
url <- paste0("https://raw.githubusercontent.com/cran/mokken/",
              "5afc93a8c268a63fdfe2d98ab08bbf05593e23b4/data/balance.rda")
inputs <- setdiff(args,"--write")
if (length(inputs)) {
  file <- inputs[1]
} else {
  file <- tempfile(fileext=".rda")
  download.file(url, file, mode="wb", quiet=TRUE)
}
# Check the exact compressed source before loading the R data.
stopifnot(unname(tools::md5sum(file)) == "563714b4096395d77475a6a7a0609bd6")
raw_data <- new.env(parent=emptyenv())
stopifnot(identical(load(file, envir=raw_data), "balance"))
b <- raw_data$balance
families <- c("W", "D", "CW", "CD", "CB")
stopifnot(identical(dim(b),c(484L,25L)), !anyNA(b), all(as.matrix(b) %in% 0:1),
          setequal(names(b),unlist(lapply(families, function(f) paste0(f, 1:5)))))
scores <- sapply(families, function(f) rowSums(b[,paste0(f,1:5)]))
cohorts <- list(all=rep(TRUE,nrow(b)),
                weight=scores[,"W"]==5,
                both=scores[,"W"]==5 & scores[,"D"]==5)
# Cross-tabulate complete distributions so the comparisons are inspectable.
results <- do.call(rbind, lapply(names(cohorts), function(cohort) {
  take <- cohorts[[cohort]]
  do.call(rbind,lapply(families,function(f) {
    counts <- tabulate(scores[take,f]+1L, nbins=6)
    data.frame(cohort=cohort, n=sum(take), family=f,
               zero=counts[1], one=counts[2], two=counts[3],
               three=counts[4], four=counts[5], five=counts[6])
  }))
}))
print(results, row.names=FALSE)
stopifnot(sum(cohorts$weight)==395, sum(cohorts$both)==209,
          sum(cohorts$weight & scores[,"CD"]==0)==191,
          sum(cohorts$both & scores[,"CD"]==0)==67)
target <- "research/counts.csv"
if ("--write" %in% args) {
  write.csv(results,target,row.names=FALSE,quote=FALSE)
} else {
  expected <- read.csv(target)
  stopifnot(isTRUE(all.equal(results,expected,check.attributes=FALSE)))
  cat("\nAll 90 aggregate counts match.\n")
}
