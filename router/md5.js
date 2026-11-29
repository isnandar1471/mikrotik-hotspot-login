/* MD5 for MikroTik CHAP login: window.hexMD5(str).
   Each character is treated as one byte (MikroTik passes chap-id/challenge as octal escapes). */
(function (g) {
  var S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  var K = [];
  for (var i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;

  function add(x, y) {
    var l = (x & 0xffff) + (y & 0xffff);
    return (((x >> 16) + (y >> 16) + (l >> 16)) << 16) | (l & 0xffff);
  }
  function rol(n, c) { return (n << c) | (n >>> (32 - c)); }

  function hexMD5(str) {
    str = String(str);
    var n = str.length, x = [], j;
    for (j = 0; j < n; j++) x[j >> 2] |= (str.charCodeAt(j) & 255) << ((j % 4) * 8);
    x[n >> 2] |= 0x80 << ((n % 4) * 8);
    var words = (((n + 8) >> 6) + 1) * 16;
    for (j = 0; j < words; j++) x[j] = x[j] | 0;
    x[words - 2] = n * 8;

    var a = 1732584193, b = -271733879, c = -1732584194, d = 271733878;
    for (var o = 0; o < words; o += 16) {
      var A = a, B = b, C = c, D = d;
      for (j = 0; j < 64; j++) {
        var f, k;
        if (j < 16) { f = (B & C) | (~B & D); k = j; }
        else if (j < 32) { f = (D & B) | (~D & C); k = (5 * j + 1) % 16; }
        else if (j < 48) { f = B ^ C ^ D; k = (3 * j + 5) % 16; }
        else { f = C ^ (B | ~D); k = (7 * j) % 16; }
        var t = D;
        D = C;
        C = B;
        B = add(B, rol(add(add(A, f), add(K[j], x[o + k])), S[(j >> 4) * 4 + (j % 4)]));
        A = t;
      }
      a = add(a, A); b = add(b, B); c = add(c, C); d = add(d, D);
    }

    var out = '', h = '0123456789abcdef', v = [a, b, c, d];
    for (j = 0; j < 16; j++) {
      var byte = (v[j >> 2] >>> ((j % 4) * 8)) & 255;
      out += h.charAt(byte >> 4) + h.charAt(byte & 15);
    }
    return out;
  }

  g.hexMD5 = hexMD5;
})(typeof window !== 'undefined' ? window : globalThis);
