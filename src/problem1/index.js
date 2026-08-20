var sum_to_n_a = function (n) {
  var sum = 0;
  var abs = Math.abs(n);
  for (var i = 1; i <= abs; i++) {
    sum += i;
  }
  return n < 0 ? -sum : sum;
};

var sum_to_n_b = function (n) {
  var abs = Math.abs(n);
  var triangular =
    abs % 2 === 0 ? (abs / 2) * (abs + 1) : abs * ((abs + 1) / 2);
  return n < 0 ? -triangular : triangular;
};

var sum_to_n_c = function (n) {
  if (n === 0) {
    return 0;
  }
  return n > 0 ? n + sum_to_n_c(n - 1) : n + sum_to_n_c(n + 1);
};
