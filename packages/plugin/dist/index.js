// opencode-pocket v0.5.1
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../../node_modules/bn.js/lib/bn.js
var require_bn = __commonJS({
  "../../node_modules/bn.js/lib/bn.js"(exports, module) {
    (function(module2, exports2) {
      "use strict";
      function assert(val, msg) {
        if (!val) throw new Error(msg || "Assertion failed");
      }
      function inherits(ctor, superCtor) {
        ctor.super_ = superCtor;
        var TempCtor = function() {
        };
        TempCtor.prototype = superCtor.prototype;
        ctor.prototype = new TempCtor();
        ctor.prototype.constructor = ctor;
      }
      function BN(number, base, endian) {
        if (BN.isBN(number)) {
          return number;
        }
        this.negative = 0;
        this.words = null;
        this.length = 0;
        this.red = null;
        if (number !== null) {
          if (base === "le" || base === "be") {
            endian = base;
            base = 10;
          }
          this._init(number || 0, base || 10, endian || "be");
        }
      }
      if (typeof module2 === "object") {
        module2.exports = BN;
      } else {
        exports2.BN = BN;
      }
      BN.BN = BN;
      BN.wordSize = 26;
      var Buffer2;
      try {
        if (typeof window !== "undefined" && typeof window.Buffer !== "undefined") {
          Buffer2 = window.Buffer;
        } else {
          Buffer2 = __require("buffer").Buffer;
        }
      } catch (e) {
      }
      BN.isBN = function isBN(num) {
        if (num instanceof BN) {
          return true;
        }
        return num !== null && typeof num === "object" && num.constructor.wordSize === BN.wordSize && Array.isArray(num.words);
      };
      BN.max = function max(left, right) {
        if (left.cmp(right) > 0) return left;
        return right;
      };
      BN.min = function min(left, right) {
        if (left.cmp(right) < 0) return left;
        return right;
      };
      BN.prototype._init = function init(number, base, endian) {
        if (typeof number === "number") {
          return this._initNumber(number, base, endian);
        }
        if (typeof number === "object") {
          return this._initArray(number, base, endian);
        }
        if (base === "hex") {
          base = 16;
        }
        assert(base === (base | 0) && base >= 2 && base <= 36);
        number = number.toString().replace(/\s+/g, "");
        var start = 0;
        if (number[0] === "-") {
          start++;
          this.negative = 1;
        }
        if (start < number.length) {
          if (base === 16) {
            this._parseHex(number, start, endian);
          } else {
            this._parseBase(number, base, start);
            if (endian === "le") {
              this._initArray(this.toArray(), base, endian);
            }
          }
        }
      };
      BN.prototype._initNumber = function _initNumber(number, base, endian) {
        if (number < 0) {
          this.negative = 1;
          number = -number;
        }
        if (number < 67108864) {
          this.words = [number & 67108863];
          this.length = 1;
        } else if (number < 4503599627370496) {
          this.words = [
            number & 67108863,
            number / 67108864 & 67108863
          ];
          this.length = 2;
        } else {
          assert(number < 9007199254740992);
          this.words = [
            number & 67108863,
            number / 67108864 & 67108863,
            1
          ];
          this.length = 3;
        }
        if (endian !== "le") return;
        this._initArray(this.toArray(), base, endian);
      };
      BN.prototype._initArray = function _initArray(number, base, endian) {
        assert(typeof number.length === "number");
        if (number.length <= 0) {
          this.words = [0];
          this.length = 1;
          return this;
        }
        this.length = Math.ceil(number.length / 3);
        this.words = new Array(this.length);
        for (var i = 0; i < this.length; i++) {
          this.words[i] = 0;
        }
        var j, w;
        var off = 0;
        if (endian === "be") {
          for (i = number.length - 1, j = 0; i >= 0; i -= 3) {
            w = number[i] | number[i - 1] << 8 | number[i - 2] << 16;
            this.words[j] |= w << off & 67108863;
            this.words[j + 1] = w >>> 26 - off & 67108863;
            off += 24;
            if (off >= 26) {
              off -= 26;
              j++;
            }
          }
        } else if (endian === "le") {
          for (i = 0, j = 0; i < number.length; i += 3) {
            w = number[i] | number[i + 1] << 8 | number[i + 2] << 16;
            this.words[j] |= w << off & 67108863;
            this.words[j + 1] = w >>> 26 - off & 67108863;
            off += 24;
            if (off >= 26) {
              off -= 26;
              j++;
            }
          }
        }
        return this.strip();
      };
      function parseHex4Bits(string, index) {
        var c = string.charCodeAt(index);
        if (c >= 65 && c <= 70) {
          return c - 55;
        } else if (c >= 97 && c <= 102) {
          return c - 87;
        } else {
          return c - 48 & 15;
        }
      }
      function parseHexByte(string, lowerBound, index) {
        var r = parseHex4Bits(string, index);
        if (index - 1 >= lowerBound) {
          r |= parseHex4Bits(string, index - 1) << 4;
        }
        return r;
      }
      BN.prototype._parseHex = function _parseHex(number, start, endian) {
        this.length = Math.ceil((number.length - start) / 6);
        this.words = new Array(this.length);
        for (var i = 0; i < this.length; i++) {
          this.words[i] = 0;
        }
        var off = 0;
        var j = 0;
        var w;
        if (endian === "be") {
          for (i = number.length - 1; i >= start; i -= 2) {
            w = parseHexByte(number, start, i) << off;
            this.words[j] |= w & 67108863;
            if (off >= 18) {
              off -= 18;
              j += 1;
              this.words[j] |= w >>> 26;
            } else {
              off += 8;
            }
          }
        } else {
          var parseLength = number.length - start;
          for (i = parseLength % 2 === 0 ? start + 1 : start; i < number.length; i += 2) {
            w = parseHexByte(number, start, i) << off;
            this.words[j] |= w & 67108863;
            if (off >= 18) {
              off -= 18;
              j += 1;
              this.words[j] |= w >>> 26;
            } else {
              off += 8;
            }
          }
        }
        this.strip();
      };
      function parseBase(str, start, end, mul) {
        var r = 0;
        var len = Math.min(str.length, end);
        for (var i = start; i < len; i++) {
          var c = str.charCodeAt(i) - 48;
          r *= mul;
          if (c >= 49) {
            r += c - 49 + 10;
          } else if (c >= 17) {
            r += c - 17 + 10;
          } else {
            r += c;
          }
        }
        return r;
      }
      BN.prototype._parseBase = function _parseBase(number, base, start) {
        this.words = [0];
        this.length = 1;
        for (var limbLen = 0, limbPow = 1; limbPow <= 67108863; limbPow *= base) {
          limbLen++;
        }
        limbLen--;
        limbPow = limbPow / base | 0;
        var total = number.length - start;
        var mod = total % limbLen;
        var end = Math.min(total, total - mod) + start;
        var word = 0;
        for (var i = start; i < end; i += limbLen) {
          word = parseBase(number, i, i + limbLen, base);
          this.imuln(limbPow);
          if (this.words[0] + word < 67108864) {
            this.words[0] += word;
          } else {
            this._iaddn(word);
          }
        }
        if (mod !== 0) {
          var pow = 1;
          word = parseBase(number, i, number.length, base);
          for (i = 0; i < mod; i++) {
            pow *= base;
          }
          this.imuln(pow);
          if (this.words[0] + word < 67108864) {
            this.words[0] += word;
          } else {
            this._iaddn(word);
          }
        }
        this.strip();
      };
      BN.prototype.copy = function copy(dest) {
        dest.words = new Array(this.length);
        for (var i = 0; i < this.length; i++) {
          dest.words[i] = this.words[i];
        }
        dest.length = this.length;
        dest.negative = this.negative;
        dest.red = this.red;
      };
      BN.prototype.clone = function clone() {
        var r = new BN(null);
        this.copy(r);
        return r;
      };
      BN.prototype._expand = function _expand(size) {
        while (this.length < size) {
          this.words[this.length++] = 0;
        }
        return this;
      };
      BN.prototype.strip = function strip() {
        while (this.length > 1 && this.words[this.length - 1] === 0) {
          this.length--;
        }
        return this._normSign();
      };
      BN.prototype._normSign = function _normSign() {
        if (this.length === 1 && this.words[0] === 0) {
          this.negative = 0;
        }
        return this;
      };
      BN.prototype.inspect = function inspect() {
        return (this.red ? "<BN-R: " : "<BN: ") + this.toString(16) + ">";
      };
      var zeros = [
        "",
        "0",
        "00",
        "000",
        "0000",
        "00000",
        "000000",
        "0000000",
        "00000000",
        "000000000",
        "0000000000",
        "00000000000",
        "000000000000",
        "0000000000000",
        "00000000000000",
        "000000000000000",
        "0000000000000000",
        "00000000000000000",
        "000000000000000000",
        "0000000000000000000",
        "00000000000000000000",
        "000000000000000000000",
        "0000000000000000000000",
        "00000000000000000000000",
        "000000000000000000000000",
        "0000000000000000000000000"
      ];
      var groupSizes = [
        0,
        0,
        25,
        16,
        12,
        11,
        10,
        9,
        8,
        8,
        7,
        7,
        7,
        7,
        6,
        6,
        6,
        6,
        6,
        6,
        6,
        5,
        5,
        5,
        5,
        5,
        5,
        5,
        5,
        5,
        5,
        5,
        5,
        5,
        5,
        5,
        5
      ];
      var groupBases = [
        0,
        0,
        33554432,
        43046721,
        16777216,
        48828125,
        60466176,
        40353607,
        16777216,
        43046721,
        1e7,
        19487171,
        35831808,
        62748517,
        7529536,
        11390625,
        16777216,
        24137569,
        34012224,
        47045881,
        64e6,
        4084101,
        5153632,
        6436343,
        7962624,
        9765625,
        11881376,
        14348907,
        17210368,
        20511149,
        243e5,
        28629151,
        33554432,
        39135393,
        45435424,
        52521875,
        60466176
      ];
      BN.prototype.toString = function toString(base, padding) {
        base = base || 10;
        padding = padding | 0 || 1;
        var out;
        if (base === 16 || base === "hex") {
          out = "";
          var off = 0;
          var carry = 0;
          for (var i = 0; i < this.length; i++) {
            var w = this.words[i];
            var word = ((w << off | carry) & 16777215).toString(16);
            carry = w >>> 24 - off & 16777215;
            off += 2;
            if (off >= 26) {
              off -= 26;
              i--;
            }
            if (carry !== 0 || i !== this.length - 1) {
              out = zeros[6 - word.length] + word + out;
            } else {
              out = word + out;
            }
          }
          if (carry !== 0) {
            out = carry.toString(16) + out;
          }
          while (out.length % padding !== 0) {
            out = "0" + out;
          }
          if (this.negative !== 0) {
            out = "-" + out;
          }
          return out;
        }
        if (base === (base | 0) && base >= 2 && base <= 36) {
          var groupSize = groupSizes[base];
          var groupBase = groupBases[base];
          out = "";
          var c = this.clone();
          c.negative = 0;
          while (!c.isZero()) {
            var r = c.modn(groupBase).toString(base);
            c = c.idivn(groupBase);
            if (!c.isZero()) {
              out = zeros[groupSize - r.length] + r + out;
            } else {
              out = r + out;
            }
          }
          if (this.isZero()) {
            out = "0" + out;
          }
          while (out.length % padding !== 0) {
            out = "0" + out;
          }
          if (this.negative !== 0) {
            out = "-" + out;
          }
          return out;
        }
        assert(false, "Base should be between 2 and 36");
      };
      BN.prototype.toNumber = function toNumber() {
        var ret = this.words[0];
        if (this.length === 2) {
          ret += this.words[1] * 67108864;
        } else if (this.length === 3 && this.words[2] === 1) {
          ret += 4503599627370496 + this.words[1] * 67108864;
        } else if (this.length > 2) {
          assert(false, "Number can only safely store up to 53 bits");
        }
        return this.negative !== 0 ? -ret : ret;
      };
      BN.prototype.toJSON = function toJSON() {
        return this.toString(16);
      };
      BN.prototype.toBuffer = function toBuffer(endian, length) {
        assert(typeof Buffer2 !== "undefined");
        return this.toArrayLike(Buffer2, endian, length);
      };
      BN.prototype.toArray = function toArray(endian, length) {
        return this.toArrayLike(Array, endian, length);
      };
      BN.prototype.toArrayLike = function toArrayLike(ArrayType, endian, length) {
        var byteLength = this.byteLength();
        var reqLength = length || Math.max(1, byteLength);
        assert(byteLength <= reqLength, "byte array longer than desired length");
        assert(reqLength > 0, "Requested array length <= 0");
        this.strip();
        var littleEndian = endian === "le";
        var res = new ArrayType(reqLength);
        var b, i;
        var q = this.clone();
        if (!littleEndian) {
          for (i = 0; i < reqLength - byteLength; i++) {
            res[i] = 0;
          }
          for (i = 0; !q.isZero(); i++) {
            b = q.andln(255);
            q.iushrn(8);
            res[reqLength - i - 1] = b;
          }
        } else {
          for (i = 0; !q.isZero(); i++) {
            b = q.andln(255);
            q.iushrn(8);
            res[i] = b;
          }
          for (; i < reqLength; i++) {
            res[i] = 0;
          }
        }
        return res;
      };
      if (Math.clz32) {
        BN.prototype._countBits = function _countBits(w) {
          return 32 - Math.clz32(w);
        };
      } else {
        BN.prototype._countBits = function _countBits(w) {
          var t = w;
          var r = 0;
          if (t >= 4096) {
            r += 13;
            t >>>= 13;
          }
          if (t >= 64) {
            r += 7;
            t >>>= 7;
          }
          if (t >= 8) {
            r += 4;
            t >>>= 4;
          }
          if (t >= 2) {
            r += 2;
            t >>>= 2;
          }
          return r + t;
        };
      }
      BN.prototype._zeroBits = function _zeroBits(w) {
        if (w === 0) return 26;
        var t = w;
        var r = 0;
        if ((t & 8191) === 0) {
          r += 13;
          t >>>= 13;
        }
        if ((t & 127) === 0) {
          r += 7;
          t >>>= 7;
        }
        if ((t & 15) === 0) {
          r += 4;
          t >>>= 4;
        }
        if ((t & 3) === 0) {
          r += 2;
          t >>>= 2;
        }
        if ((t & 1) === 0) {
          r++;
        }
        return r;
      };
      BN.prototype.bitLength = function bitLength() {
        var w = this.words[this.length - 1];
        var hi = this._countBits(w);
        return (this.length - 1) * 26 + hi;
      };
      function toBitArray(num) {
        var w = new Array(num.bitLength());
        for (var bit = 0; bit < w.length; bit++) {
          var off = bit / 26 | 0;
          var wbit = bit % 26;
          w[bit] = (num.words[off] & 1 << wbit) >>> wbit;
        }
        return w;
      }
      BN.prototype.zeroBits = function zeroBits() {
        if (this.isZero()) return 0;
        var r = 0;
        for (var i = 0; i < this.length; i++) {
          var b = this._zeroBits(this.words[i]);
          r += b;
          if (b !== 26) break;
        }
        return r;
      };
      BN.prototype.byteLength = function byteLength() {
        return Math.ceil(this.bitLength() / 8);
      };
      BN.prototype.toTwos = function toTwos(width) {
        if (this.negative !== 0) {
          return this.abs().inotn(width).iaddn(1);
        }
        return this.clone();
      };
      BN.prototype.fromTwos = function fromTwos(width) {
        if (this.testn(width - 1)) {
          return this.notn(width).iaddn(1).ineg();
        }
        return this.clone();
      };
      BN.prototype.isNeg = function isNeg() {
        return this.negative !== 0;
      };
      BN.prototype.neg = function neg() {
        return this.clone().ineg();
      };
      BN.prototype.ineg = function ineg() {
        if (!this.isZero()) {
          this.negative ^= 1;
        }
        return this;
      };
      BN.prototype.iuor = function iuor(num) {
        while (this.length < num.length) {
          this.words[this.length++] = 0;
        }
        for (var i = 0; i < num.length; i++) {
          this.words[i] = this.words[i] | num.words[i];
        }
        return this.strip();
      };
      BN.prototype.ior = function ior(num) {
        assert((this.negative | num.negative) === 0);
        return this.iuor(num);
      };
      BN.prototype.or = function or(num) {
        if (this.length > num.length) return this.clone().ior(num);
        return num.clone().ior(this);
      };
      BN.prototype.uor = function uor(num) {
        if (this.length > num.length) return this.clone().iuor(num);
        return num.clone().iuor(this);
      };
      BN.prototype.iuand = function iuand(num) {
        var b;
        if (this.length > num.length) {
          b = num;
        } else {
          b = this;
        }
        for (var i = 0; i < b.length; i++) {
          this.words[i] = this.words[i] & num.words[i];
        }
        this.length = b.length;
        return this.strip();
      };
      BN.prototype.iand = function iand(num) {
        assert((this.negative | num.negative) === 0);
        return this.iuand(num);
      };
      BN.prototype.and = function and(num) {
        if (this.length > num.length) return this.clone().iand(num);
        return num.clone().iand(this);
      };
      BN.prototype.uand = function uand(num) {
        if (this.length > num.length) return this.clone().iuand(num);
        return num.clone().iuand(this);
      };
      BN.prototype.iuxor = function iuxor(num) {
        var a;
        var b;
        if (this.length > num.length) {
          a = this;
          b = num;
        } else {
          a = num;
          b = this;
        }
        for (var i = 0; i < b.length; i++) {
          this.words[i] = a.words[i] ^ b.words[i];
        }
        if (this !== a) {
          for (; i < a.length; i++) {
            this.words[i] = a.words[i];
          }
        }
        this.length = a.length;
        return this.strip();
      };
      BN.prototype.ixor = function ixor(num) {
        assert((this.negative | num.negative) === 0);
        return this.iuxor(num);
      };
      BN.prototype.xor = function xor(num) {
        if (this.length > num.length) return this.clone().ixor(num);
        return num.clone().ixor(this);
      };
      BN.prototype.uxor = function uxor(num) {
        if (this.length > num.length) return this.clone().iuxor(num);
        return num.clone().iuxor(this);
      };
      BN.prototype.inotn = function inotn(width) {
        assert(typeof width === "number" && width >= 0);
        var bytesNeeded = Math.ceil(width / 26) | 0;
        var bitsLeft = width % 26;
        this._expand(bytesNeeded);
        if (bitsLeft > 0) {
          bytesNeeded--;
        }
        for (var i = 0; i < bytesNeeded; i++) {
          this.words[i] = ~this.words[i] & 67108863;
        }
        if (bitsLeft > 0) {
          this.words[i] = ~this.words[i] & 67108863 >> 26 - bitsLeft;
          i++;
        }
        for (; i < this.length; i++) {
          this.words[i] = 0;
        }
        return this.strip();
      };
      BN.prototype.notn = function notn(width) {
        return this.clone().inotn(width);
      };
      BN.prototype.setn = function setn(bit, val) {
        assert(typeof bit === "number" && bit >= 0);
        var off = bit / 26 | 0;
        var wbit = bit % 26;
        this._expand(off + 1);
        if (val) {
          this.words[off] = this.words[off] | 1 << wbit;
        } else {
          this.words[off] = this.words[off] & ~(1 << wbit);
        }
        return this.strip();
      };
      BN.prototype.iadd = function iadd(num) {
        var r;
        if (this.negative !== 0 && num.negative === 0) {
          this.negative = 0;
          r = this.isub(num);
          this.negative ^= 1;
          return this._normSign();
        } else if (this.negative === 0 && num.negative !== 0) {
          num.negative = 0;
          r = this.isub(num);
          num.negative = 1;
          return r._normSign();
        }
        var a, b;
        if (this.length > num.length) {
          a = this;
          b = num;
        } else {
          a = num;
          b = this;
        }
        var carry = 0;
        for (var i = 0; i < b.length; i++) {
          r = (a.words[i] | 0) + (b.words[i] | 0) + carry;
          this.words[i] = r & 67108863;
          carry = r >>> 26;
        }
        for (; carry !== 0 && i < a.length; i++) {
          r = (a.words[i] | 0) + carry;
          this.words[i] = r & 67108863;
          carry = r >>> 26;
        }
        this.length = a.length;
        if (carry !== 0) {
          this.words[this.length] = carry;
          this.length++;
        } else if (a !== this) {
          for (; i < a.length; i++) {
            this.words[i] = a.words[i];
          }
        }
        return this;
      };
      BN.prototype.add = function add(num) {
        var res;
        if (num.negative !== 0 && this.negative === 0) {
          num.negative = 0;
          res = this.sub(num);
          num.negative ^= 1;
          return res;
        } else if (num.negative === 0 && this.negative !== 0) {
          this.negative = 0;
          res = num.sub(this);
          this.negative = 1;
          return res;
        }
        if (this.length > num.length) return this.clone().iadd(num);
        return num.clone().iadd(this);
      };
      BN.prototype.isub = function isub(num) {
        if (num.negative !== 0) {
          num.negative = 0;
          var r = this.iadd(num);
          num.negative = 1;
          return r._normSign();
        } else if (this.negative !== 0) {
          this.negative = 0;
          this.iadd(num);
          this.negative = 1;
          return this._normSign();
        }
        var cmp = this.cmp(num);
        if (cmp === 0) {
          this.negative = 0;
          this.length = 1;
          this.words[0] = 0;
          return this;
        }
        var a, b;
        if (cmp > 0) {
          a = this;
          b = num;
        } else {
          a = num;
          b = this;
        }
        var carry = 0;
        for (var i = 0; i < b.length; i++) {
          r = (a.words[i] | 0) - (b.words[i] | 0) + carry;
          carry = r >> 26;
          this.words[i] = r & 67108863;
        }
        for (; carry !== 0 && i < a.length; i++) {
          r = (a.words[i] | 0) + carry;
          carry = r >> 26;
          this.words[i] = r & 67108863;
        }
        if (carry === 0 && i < a.length && a !== this) {
          for (; i < a.length; i++) {
            this.words[i] = a.words[i];
          }
        }
        this.length = Math.max(this.length, i);
        if (a !== this) {
          this.negative = 1;
        }
        return this.strip();
      };
      BN.prototype.sub = function sub(num) {
        return this.clone().isub(num);
      };
      function smallMulTo(self, num, out) {
        out.negative = num.negative ^ self.negative;
        var len = self.length + num.length | 0;
        out.length = len;
        len = len - 1 | 0;
        var a = self.words[0] | 0;
        var b = num.words[0] | 0;
        var r = a * b;
        var lo = r & 67108863;
        var carry = r / 67108864 | 0;
        out.words[0] = lo;
        for (var k = 1; k < len; k++) {
          var ncarry = carry >>> 26;
          var rword = carry & 67108863;
          var maxJ = Math.min(k, num.length - 1);
          for (var j = Math.max(0, k - self.length + 1); j <= maxJ; j++) {
            var i = k - j | 0;
            a = self.words[i] | 0;
            b = num.words[j] | 0;
            r = a * b + rword;
            ncarry += r / 67108864 | 0;
            rword = r & 67108863;
          }
          out.words[k] = rword | 0;
          carry = ncarry | 0;
        }
        if (carry !== 0) {
          out.words[k] = carry | 0;
        } else {
          out.length--;
        }
        return out.strip();
      }
      var comb10MulTo = function comb10MulTo2(self, num, out) {
        var a = self.words;
        var b = num.words;
        var o = out.words;
        var c = 0;
        var lo;
        var mid;
        var hi;
        var a0 = a[0] | 0;
        var al0 = a0 & 8191;
        var ah0 = a0 >>> 13;
        var a1 = a[1] | 0;
        var al1 = a1 & 8191;
        var ah1 = a1 >>> 13;
        var a2 = a[2] | 0;
        var al2 = a2 & 8191;
        var ah2 = a2 >>> 13;
        var a3 = a[3] | 0;
        var al3 = a3 & 8191;
        var ah3 = a3 >>> 13;
        var a4 = a[4] | 0;
        var al4 = a4 & 8191;
        var ah4 = a4 >>> 13;
        var a5 = a[5] | 0;
        var al5 = a5 & 8191;
        var ah5 = a5 >>> 13;
        var a6 = a[6] | 0;
        var al6 = a6 & 8191;
        var ah6 = a6 >>> 13;
        var a7 = a[7] | 0;
        var al7 = a7 & 8191;
        var ah7 = a7 >>> 13;
        var a8 = a[8] | 0;
        var al8 = a8 & 8191;
        var ah8 = a8 >>> 13;
        var a9 = a[9] | 0;
        var al9 = a9 & 8191;
        var ah9 = a9 >>> 13;
        var b0 = b[0] | 0;
        var bl0 = b0 & 8191;
        var bh0 = b0 >>> 13;
        var b1 = b[1] | 0;
        var bl1 = b1 & 8191;
        var bh1 = b1 >>> 13;
        var b2 = b[2] | 0;
        var bl2 = b2 & 8191;
        var bh2 = b2 >>> 13;
        var b3 = b[3] | 0;
        var bl3 = b3 & 8191;
        var bh3 = b3 >>> 13;
        var b4 = b[4] | 0;
        var bl4 = b4 & 8191;
        var bh4 = b4 >>> 13;
        var b5 = b[5] | 0;
        var bl5 = b5 & 8191;
        var bh5 = b5 >>> 13;
        var b6 = b[6] | 0;
        var bl6 = b6 & 8191;
        var bh6 = b6 >>> 13;
        var b7 = b[7] | 0;
        var bl7 = b7 & 8191;
        var bh7 = b7 >>> 13;
        var b8 = b[8] | 0;
        var bl8 = b8 & 8191;
        var bh8 = b8 >>> 13;
        var b9 = b[9] | 0;
        var bl9 = b9 & 8191;
        var bh9 = b9 >>> 13;
        out.negative = self.negative ^ num.negative;
        out.length = 19;
        lo = Math.imul(al0, bl0);
        mid = Math.imul(al0, bh0);
        mid = mid + Math.imul(ah0, bl0) | 0;
        hi = Math.imul(ah0, bh0);
        var w0 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w0 >>> 26) | 0;
        w0 &= 67108863;
        lo = Math.imul(al1, bl0);
        mid = Math.imul(al1, bh0);
        mid = mid + Math.imul(ah1, bl0) | 0;
        hi = Math.imul(ah1, bh0);
        lo = lo + Math.imul(al0, bl1) | 0;
        mid = mid + Math.imul(al0, bh1) | 0;
        mid = mid + Math.imul(ah0, bl1) | 0;
        hi = hi + Math.imul(ah0, bh1) | 0;
        var w1 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w1 >>> 26) | 0;
        w1 &= 67108863;
        lo = Math.imul(al2, bl0);
        mid = Math.imul(al2, bh0);
        mid = mid + Math.imul(ah2, bl0) | 0;
        hi = Math.imul(ah2, bh0);
        lo = lo + Math.imul(al1, bl1) | 0;
        mid = mid + Math.imul(al1, bh1) | 0;
        mid = mid + Math.imul(ah1, bl1) | 0;
        hi = hi + Math.imul(ah1, bh1) | 0;
        lo = lo + Math.imul(al0, bl2) | 0;
        mid = mid + Math.imul(al0, bh2) | 0;
        mid = mid + Math.imul(ah0, bl2) | 0;
        hi = hi + Math.imul(ah0, bh2) | 0;
        var w2 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w2 >>> 26) | 0;
        w2 &= 67108863;
        lo = Math.imul(al3, bl0);
        mid = Math.imul(al3, bh0);
        mid = mid + Math.imul(ah3, bl0) | 0;
        hi = Math.imul(ah3, bh0);
        lo = lo + Math.imul(al2, bl1) | 0;
        mid = mid + Math.imul(al2, bh1) | 0;
        mid = mid + Math.imul(ah2, bl1) | 0;
        hi = hi + Math.imul(ah2, bh1) | 0;
        lo = lo + Math.imul(al1, bl2) | 0;
        mid = mid + Math.imul(al1, bh2) | 0;
        mid = mid + Math.imul(ah1, bl2) | 0;
        hi = hi + Math.imul(ah1, bh2) | 0;
        lo = lo + Math.imul(al0, bl3) | 0;
        mid = mid + Math.imul(al0, bh3) | 0;
        mid = mid + Math.imul(ah0, bl3) | 0;
        hi = hi + Math.imul(ah0, bh3) | 0;
        var w3 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w3 >>> 26) | 0;
        w3 &= 67108863;
        lo = Math.imul(al4, bl0);
        mid = Math.imul(al4, bh0);
        mid = mid + Math.imul(ah4, bl0) | 0;
        hi = Math.imul(ah4, bh0);
        lo = lo + Math.imul(al3, bl1) | 0;
        mid = mid + Math.imul(al3, bh1) | 0;
        mid = mid + Math.imul(ah3, bl1) | 0;
        hi = hi + Math.imul(ah3, bh1) | 0;
        lo = lo + Math.imul(al2, bl2) | 0;
        mid = mid + Math.imul(al2, bh2) | 0;
        mid = mid + Math.imul(ah2, bl2) | 0;
        hi = hi + Math.imul(ah2, bh2) | 0;
        lo = lo + Math.imul(al1, bl3) | 0;
        mid = mid + Math.imul(al1, bh3) | 0;
        mid = mid + Math.imul(ah1, bl3) | 0;
        hi = hi + Math.imul(ah1, bh3) | 0;
        lo = lo + Math.imul(al0, bl4) | 0;
        mid = mid + Math.imul(al0, bh4) | 0;
        mid = mid + Math.imul(ah0, bl4) | 0;
        hi = hi + Math.imul(ah0, bh4) | 0;
        var w4 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w4 >>> 26) | 0;
        w4 &= 67108863;
        lo = Math.imul(al5, bl0);
        mid = Math.imul(al5, bh0);
        mid = mid + Math.imul(ah5, bl0) | 0;
        hi = Math.imul(ah5, bh0);
        lo = lo + Math.imul(al4, bl1) | 0;
        mid = mid + Math.imul(al4, bh1) | 0;
        mid = mid + Math.imul(ah4, bl1) | 0;
        hi = hi + Math.imul(ah4, bh1) | 0;
        lo = lo + Math.imul(al3, bl2) | 0;
        mid = mid + Math.imul(al3, bh2) | 0;
        mid = mid + Math.imul(ah3, bl2) | 0;
        hi = hi + Math.imul(ah3, bh2) | 0;
        lo = lo + Math.imul(al2, bl3) | 0;
        mid = mid + Math.imul(al2, bh3) | 0;
        mid = mid + Math.imul(ah2, bl3) | 0;
        hi = hi + Math.imul(ah2, bh3) | 0;
        lo = lo + Math.imul(al1, bl4) | 0;
        mid = mid + Math.imul(al1, bh4) | 0;
        mid = mid + Math.imul(ah1, bl4) | 0;
        hi = hi + Math.imul(ah1, bh4) | 0;
        lo = lo + Math.imul(al0, bl5) | 0;
        mid = mid + Math.imul(al0, bh5) | 0;
        mid = mid + Math.imul(ah0, bl5) | 0;
        hi = hi + Math.imul(ah0, bh5) | 0;
        var w5 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w5 >>> 26) | 0;
        w5 &= 67108863;
        lo = Math.imul(al6, bl0);
        mid = Math.imul(al6, bh0);
        mid = mid + Math.imul(ah6, bl0) | 0;
        hi = Math.imul(ah6, bh0);
        lo = lo + Math.imul(al5, bl1) | 0;
        mid = mid + Math.imul(al5, bh1) | 0;
        mid = mid + Math.imul(ah5, bl1) | 0;
        hi = hi + Math.imul(ah5, bh1) | 0;
        lo = lo + Math.imul(al4, bl2) | 0;
        mid = mid + Math.imul(al4, bh2) | 0;
        mid = mid + Math.imul(ah4, bl2) | 0;
        hi = hi + Math.imul(ah4, bh2) | 0;
        lo = lo + Math.imul(al3, bl3) | 0;
        mid = mid + Math.imul(al3, bh3) | 0;
        mid = mid + Math.imul(ah3, bl3) | 0;
        hi = hi + Math.imul(ah3, bh3) | 0;
        lo = lo + Math.imul(al2, bl4) | 0;
        mid = mid + Math.imul(al2, bh4) | 0;
        mid = mid + Math.imul(ah2, bl4) | 0;
        hi = hi + Math.imul(ah2, bh4) | 0;
        lo = lo + Math.imul(al1, bl5) | 0;
        mid = mid + Math.imul(al1, bh5) | 0;
        mid = mid + Math.imul(ah1, bl5) | 0;
        hi = hi + Math.imul(ah1, bh5) | 0;
        lo = lo + Math.imul(al0, bl6) | 0;
        mid = mid + Math.imul(al0, bh6) | 0;
        mid = mid + Math.imul(ah0, bl6) | 0;
        hi = hi + Math.imul(ah0, bh6) | 0;
        var w6 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w6 >>> 26) | 0;
        w6 &= 67108863;
        lo = Math.imul(al7, bl0);
        mid = Math.imul(al7, bh0);
        mid = mid + Math.imul(ah7, bl0) | 0;
        hi = Math.imul(ah7, bh0);
        lo = lo + Math.imul(al6, bl1) | 0;
        mid = mid + Math.imul(al6, bh1) | 0;
        mid = mid + Math.imul(ah6, bl1) | 0;
        hi = hi + Math.imul(ah6, bh1) | 0;
        lo = lo + Math.imul(al5, bl2) | 0;
        mid = mid + Math.imul(al5, bh2) | 0;
        mid = mid + Math.imul(ah5, bl2) | 0;
        hi = hi + Math.imul(ah5, bh2) | 0;
        lo = lo + Math.imul(al4, bl3) | 0;
        mid = mid + Math.imul(al4, bh3) | 0;
        mid = mid + Math.imul(ah4, bl3) | 0;
        hi = hi + Math.imul(ah4, bh3) | 0;
        lo = lo + Math.imul(al3, bl4) | 0;
        mid = mid + Math.imul(al3, bh4) | 0;
        mid = mid + Math.imul(ah3, bl4) | 0;
        hi = hi + Math.imul(ah3, bh4) | 0;
        lo = lo + Math.imul(al2, bl5) | 0;
        mid = mid + Math.imul(al2, bh5) | 0;
        mid = mid + Math.imul(ah2, bl5) | 0;
        hi = hi + Math.imul(ah2, bh5) | 0;
        lo = lo + Math.imul(al1, bl6) | 0;
        mid = mid + Math.imul(al1, bh6) | 0;
        mid = mid + Math.imul(ah1, bl6) | 0;
        hi = hi + Math.imul(ah1, bh6) | 0;
        lo = lo + Math.imul(al0, bl7) | 0;
        mid = mid + Math.imul(al0, bh7) | 0;
        mid = mid + Math.imul(ah0, bl7) | 0;
        hi = hi + Math.imul(ah0, bh7) | 0;
        var w7 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w7 >>> 26) | 0;
        w7 &= 67108863;
        lo = Math.imul(al8, bl0);
        mid = Math.imul(al8, bh0);
        mid = mid + Math.imul(ah8, bl0) | 0;
        hi = Math.imul(ah8, bh0);
        lo = lo + Math.imul(al7, bl1) | 0;
        mid = mid + Math.imul(al7, bh1) | 0;
        mid = mid + Math.imul(ah7, bl1) | 0;
        hi = hi + Math.imul(ah7, bh1) | 0;
        lo = lo + Math.imul(al6, bl2) | 0;
        mid = mid + Math.imul(al6, bh2) | 0;
        mid = mid + Math.imul(ah6, bl2) | 0;
        hi = hi + Math.imul(ah6, bh2) | 0;
        lo = lo + Math.imul(al5, bl3) | 0;
        mid = mid + Math.imul(al5, bh3) | 0;
        mid = mid + Math.imul(ah5, bl3) | 0;
        hi = hi + Math.imul(ah5, bh3) | 0;
        lo = lo + Math.imul(al4, bl4) | 0;
        mid = mid + Math.imul(al4, bh4) | 0;
        mid = mid + Math.imul(ah4, bl4) | 0;
        hi = hi + Math.imul(ah4, bh4) | 0;
        lo = lo + Math.imul(al3, bl5) | 0;
        mid = mid + Math.imul(al3, bh5) | 0;
        mid = mid + Math.imul(ah3, bl5) | 0;
        hi = hi + Math.imul(ah3, bh5) | 0;
        lo = lo + Math.imul(al2, bl6) | 0;
        mid = mid + Math.imul(al2, bh6) | 0;
        mid = mid + Math.imul(ah2, bl6) | 0;
        hi = hi + Math.imul(ah2, bh6) | 0;
        lo = lo + Math.imul(al1, bl7) | 0;
        mid = mid + Math.imul(al1, bh7) | 0;
        mid = mid + Math.imul(ah1, bl7) | 0;
        hi = hi + Math.imul(ah1, bh7) | 0;
        lo = lo + Math.imul(al0, bl8) | 0;
        mid = mid + Math.imul(al0, bh8) | 0;
        mid = mid + Math.imul(ah0, bl8) | 0;
        hi = hi + Math.imul(ah0, bh8) | 0;
        var w8 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w8 >>> 26) | 0;
        w8 &= 67108863;
        lo = Math.imul(al9, bl0);
        mid = Math.imul(al9, bh0);
        mid = mid + Math.imul(ah9, bl0) | 0;
        hi = Math.imul(ah9, bh0);
        lo = lo + Math.imul(al8, bl1) | 0;
        mid = mid + Math.imul(al8, bh1) | 0;
        mid = mid + Math.imul(ah8, bl1) | 0;
        hi = hi + Math.imul(ah8, bh1) | 0;
        lo = lo + Math.imul(al7, bl2) | 0;
        mid = mid + Math.imul(al7, bh2) | 0;
        mid = mid + Math.imul(ah7, bl2) | 0;
        hi = hi + Math.imul(ah7, bh2) | 0;
        lo = lo + Math.imul(al6, bl3) | 0;
        mid = mid + Math.imul(al6, bh3) | 0;
        mid = mid + Math.imul(ah6, bl3) | 0;
        hi = hi + Math.imul(ah6, bh3) | 0;
        lo = lo + Math.imul(al5, bl4) | 0;
        mid = mid + Math.imul(al5, bh4) | 0;
        mid = mid + Math.imul(ah5, bl4) | 0;
        hi = hi + Math.imul(ah5, bh4) | 0;
        lo = lo + Math.imul(al4, bl5) | 0;
        mid = mid + Math.imul(al4, bh5) | 0;
        mid = mid + Math.imul(ah4, bl5) | 0;
        hi = hi + Math.imul(ah4, bh5) | 0;
        lo = lo + Math.imul(al3, bl6) | 0;
        mid = mid + Math.imul(al3, bh6) | 0;
        mid = mid + Math.imul(ah3, bl6) | 0;
        hi = hi + Math.imul(ah3, bh6) | 0;
        lo = lo + Math.imul(al2, bl7) | 0;
        mid = mid + Math.imul(al2, bh7) | 0;
        mid = mid + Math.imul(ah2, bl7) | 0;
        hi = hi + Math.imul(ah2, bh7) | 0;
        lo = lo + Math.imul(al1, bl8) | 0;
        mid = mid + Math.imul(al1, bh8) | 0;
        mid = mid + Math.imul(ah1, bl8) | 0;
        hi = hi + Math.imul(ah1, bh8) | 0;
        lo = lo + Math.imul(al0, bl9) | 0;
        mid = mid + Math.imul(al0, bh9) | 0;
        mid = mid + Math.imul(ah0, bl9) | 0;
        hi = hi + Math.imul(ah0, bh9) | 0;
        var w9 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w9 >>> 26) | 0;
        w9 &= 67108863;
        lo = Math.imul(al9, bl1);
        mid = Math.imul(al9, bh1);
        mid = mid + Math.imul(ah9, bl1) | 0;
        hi = Math.imul(ah9, bh1);
        lo = lo + Math.imul(al8, bl2) | 0;
        mid = mid + Math.imul(al8, bh2) | 0;
        mid = mid + Math.imul(ah8, bl2) | 0;
        hi = hi + Math.imul(ah8, bh2) | 0;
        lo = lo + Math.imul(al7, bl3) | 0;
        mid = mid + Math.imul(al7, bh3) | 0;
        mid = mid + Math.imul(ah7, bl3) | 0;
        hi = hi + Math.imul(ah7, bh3) | 0;
        lo = lo + Math.imul(al6, bl4) | 0;
        mid = mid + Math.imul(al6, bh4) | 0;
        mid = mid + Math.imul(ah6, bl4) | 0;
        hi = hi + Math.imul(ah6, bh4) | 0;
        lo = lo + Math.imul(al5, bl5) | 0;
        mid = mid + Math.imul(al5, bh5) | 0;
        mid = mid + Math.imul(ah5, bl5) | 0;
        hi = hi + Math.imul(ah5, bh5) | 0;
        lo = lo + Math.imul(al4, bl6) | 0;
        mid = mid + Math.imul(al4, bh6) | 0;
        mid = mid + Math.imul(ah4, bl6) | 0;
        hi = hi + Math.imul(ah4, bh6) | 0;
        lo = lo + Math.imul(al3, bl7) | 0;
        mid = mid + Math.imul(al3, bh7) | 0;
        mid = mid + Math.imul(ah3, bl7) | 0;
        hi = hi + Math.imul(ah3, bh7) | 0;
        lo = lo + Math.imul(al2, bl8) | 0;
        mid = mid + Math.imul(al2, bh8) | 0;
        mid = mid + Math.imul(ah2, bl8) | 0;
        hi = hi + Math.imul(ah2, bh8) | 0;
        lo = lo + Math.imul(al1, bl9) | 0;
        mid = mid + Math.imul(al1, bh9) | 0;
        mid = mid + Math.imul(ah1, bl9) | 0;
        hi = hi + Math.imul(ah1, bh9) | 0;
        var w10 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w10 >>> 26) | 0;
        w10 &= 67108863;
        lo = Math.imul(al9, bl2);
        mid = Math.imul(al9, bh2);
        mid = mid + Math.imul(ah9, bl2) | 0;
        hi = Math.imul(ah9, bh2);
        lo = lo + Math.imul(al8, bl3) | 0;
        mid = mid + Math.imul(al8, bh3) | 0;
        mid = mid + Math.imul(ah8, bl3) | 0;
        hi = hi + Math.imul(ah8, bh3) | 0;
        lo = lo + Math.imul(al7, bl4) | 0;
        mid = mid + Math.imul(al7, bh4) | 0;
        mid = mid + Math.imul(ah7, bl4) | 0;
        hi = hi + Math.imul(ah7, bh4) | 0;
        lo = lo + Math.imul(al6, bl5) | 0;
        mid = mid + Math.imul(al6, bh5) | 0;
        mid = mid + Math.imul(ah6, bl5) | 0;
        hi = hi + Math.imul(ah6, bh5) | 0;
        lo = lo + Math.imul(al5, bl6) | 0;
        mid = mid + Math.imul(al5, bh6) | 0;
        mid = mid + Math.imul(ah5, bl6) | 0;
        hi = hi + Math.imul(ah5, bh6) | 0;
        lo = lo + Math.imul(al4, bl7) | 0;
        mid = mid + Math.imul(al4, bh7) | 0;
        mid = mid + Math.imul(ah4, bl7) | 0;
        hi = hi + Math.imul(ah4, bh7) | 0;
        lo = lo + Math.imul(al3, bl8) | 0;
        mid = mid + Math.imul(al3, bh8) | 0;
        mid = mid + Math.imul(ah3, bl8) | 0;
        hi = hi + Math.imul(ah3, bh8) | 0;
        lo = lo + Math.imul(al2, bl9) | 0;
        mid = mid + Math.imul(al2, bh9) | 0;
        mid = mid + Math.imul(ah2, bl9) | 0;
        hi = hi + Math.imul(ah2, bh9) | 0;
        var w11 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w11 >>> 26) | 0;
        w11 &= 67108863;
        lo = Math.imul(al9, bl3);
        mid = Math.imul(al9, bh3);
        mid = mid + Math.imul(ah9, bl3) | 0;
        hi = Math.imul(ah9, bh3);
        lo = lo + Math.imul(al8, bl4) | 0;
        mid = mid + Math.imul(al8, bh4) | 0;
        mid = mid + Math.imul(ah8, bl4) | 0;
        hi = hi + Math.imul(ah8, bh4) | 0;
        lo = lo + Math.imul(al7, bl5) | 0;
        mid = mid + Math.imul(al7, bh5) | 0;
        mid = mid + Math.imul(ah7, bl5) | 0;
        hi = hi + Math.imul(ah7, bh5) | 0;
        lo = lo + Math.imul(al6, bl6) | 0;
        mid = mid + Math.imul(al6, bh6) | 0;
        mid = mid + Math.imul(ah6, bl6) | 0;
        hi = hi + Math.imul(ah6, bh6) | 0;
        lo = lo + Math.imul(al5, bl7) | 0;
        mid = mid + Math.imul(al5, bh7) | 0;
        mid = mid + Math.imul(ah5, bl7) | 0;
        hi = hi + Math.imul(ah5, bh7) | 0;
        lo = lo + Math.imul(al4, bl8) | 0;
        mid = mid + Math.imul(al4, bh8) | 0;
        mid = mid + Math.imul(ah4, bl8) | 0;
        hi = hi + Math.imul(ah4, bh8) | 0;
        lo = lo + Math.imul(al3, bl9) | 0;
        mid = mid + Math.imul(al3, bh9) | 0;
        mid = mid + Math.imul(ah3, bl9) | 0;
        hi = hi + Math.imul(ah3, bh9) | 0;
        var w12 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w12 >>> 26) | 0;
        w12 &= 67108863;
        lo = Math.imul(al9, bl4);
        mid = Math.imul(al9, bh4);
        mid = mid + Math.imul(ah9, bl4) | 0;
        hi = Math.imul(ah9, bh4);
        lo = lo + Math.imul(al8, bl5) | 0;
        mid = mid + Math.imul(al8, bh5) | 0;
        mid = mid + Math.imul(ah8, bl5) | 0;
        hi = hi + Math.imul(ah8, bh5) | 0;
        lo = lo + Math.imul(al7, bl6) | 0;
        mid = mid + Math.imul(al7, bh6) | 0;
        mid = mid + Math.imul(ah7, bl6) | 0;
        hi = hi + Math.imul(ah7, bh6) | 0;
        lo = lo + Math.imul(al6, bl7) | 0;
        mid = mid + Math.imul(al6, bh7) | 0;
        mid = mid + Math.imul(ah6, bl7) | 0;
        hi = hi + Math.imul(ah6, bh7) | 0;
        lo = lo + Math.imul(al5, bl8) | 0;
        mid = mid + Math.imul(al5, bh8) | 0;
        mid = mid + Math.imul(ah5, bl8) | 0;
        hi = hi + Math.imul(ah5, bh8) | 0;
        lo = lo + Math.imul(al4, bl9) | 0;
        mid = mid + Math.imul(al4, bh9) | 0;
        mid = mid + Math.imul(ah4, bl9) | 0;
        hi = hi + Math.imul(ah4, bh9) | 0;
        var w13 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w13 >>> 26) | 0;
        w13 &= 67108863;
        lo = Math.imul(al9, bl5);
        mid = Math.imul(al9, bh5);
        mid = mid + Math.imul(ah9, bl5) | 0;
        hi = Math.imul(ah9, bh5);
        lo = lo + Math.imul(al8, bl6) | 0;
        mid = mid + Math.imul(al8, bh6) | 0;
        mid = mid + Math.imul(ah8, bl6) | 0;
        hi = hi + Math.imul(ah8, bh6) | 0;
        lo = lo + Math.imul(al7, bl7) | 0;
        mid = mid + Math.imul(al7, bh7) | 0;
        mid = mid + Math.imul(ah7, bl7) | 0;
        hi = hi + Math.imul(ah7, bh7) | 0;
        lo = lo + Math.imul(al6, bl8) | 0;
        mid = mid + Math.imul(al6, bh8) | 0;
        mid = mid + Math.imul(ah6, bl8) | 0;
        hi = hi + Math.imul(ah6, bh8) | 0;
        lo = lo + Math.imul(al5, bl9) | 0;
        mid = mid + Math.imul(al5, bh9) | 0;
        mid = mid + Math.imul(ah5, bl9) | 0;
        hi = hi + Math.imul(ah5, bh9) | 0;
        var w14 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w14 >>> 26) | 0;
        w14 &= 67108863;
        lo = Math.imul(al9, bl6);
        mid = Math.imul(al9, bh6);
        mid = mid + Math.imul(ah9, bl6) | 0;
        hi = Math.imul(ah9, bh6);
        lo = lo + Math.imul(al8, bl7) | 0;
        mid = mid + Math.imul(al8, bh7) | 0;
        mid = mid + Math.imul(ah8, bl7) | 0;
        hi = hi + Math.imul(ah8, bh7) | 0;
        lo = lo + Math.imul(al7, bl8) | 0;
        mid = mid + Math.imul(al7, bh8) | 0;
        mid = mid + Math.imul(ah7, bl8) | 0;
        hi = hi + Math.imul(ah7, bh8) | 0;
        lo = lo + Math.imul(al6, bl9) | 0;
        mid = mid + Math.imul(al6, bh9) | 0;
        mid = mid + Math.imul(ah6, bl9) | 0;
        hi = hi + Math.imul(ah6, bh9) | 0;
        var w15 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w15 >>> 26) | 0;
        w15 &= 67108863;
        lo = Math.imul(al9, bl7);
        mid = Math.imul(al9, bh7);
        mid = mid + Math.imul(ah9, bl7) | 0;
        hi = Math.imul(ah9, bh7);
        lo = lo + Math.imul(al8, bl8) | 0;
        mid = mid + Math.imul(al8, bh8) | 0;
        mid = mid + Math.imul(ah8, bl8) | 0;
        hi = hi + Math.imul(ah8, bh8) | 0;
        lo = lo + Math.imul(al7, bl9) | 0;
        mid = mid + Math.imul(al7, bh9) | 0;
        mid = mid + Math.imul(ah7, bl9) | 0;
        hi = hi + Math.imul(ah7, bh9) | 0;
        var w16 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w16 >>> 26) | 0;
        w16 &= 67108863;
        lo = Math.imul(al9, bl8);
        mid = Math.imul(al9, bh8);
        mid = mid + Math.imul(ah9, bl8) | 0;
        hi = Math.imul(ah9, bh8);
        lo = lo + Math.imul(al8, bl9) | 0;
        mid = mid + Math.imul(al8, bh9) | 0;
        mid = mid + Math.imul(ah8, bl9) | 0;
        hi = hi + Math.imul(ah8, bh9) | 0;
        var w17 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w17 >>> 26) | 0;
        w17 &= 67108863;
        lo = Math.imul(al9, bl9);
        mid = Math.imul(al9, bh9);
        mid = mid + Math.imul(ah9, bl9) | 0;
        hi = Math.imul(ah9, bh9);
        var w18 = (c + lo | 0) + ((mid & 8191) << 13) | 0;
        c = (hi + (mid >>> 13) | 0) + (w18 >>> 26) | 0;
        w18 &= 67108863;
        o[0] = w0;
        o[1] = w1;
        o[2] = w2;
        o[3] = w3;
        o[4] = w4;
        o[5] = w5;
        o[6] = w6;
        o[7] = w7;
        o[8] = w8;
        o[9] = w9;
        o[10] = w10;
        o[11] = w11;
        o[12] = w12;
        o[13] = w13;
        o[14] = w14;
        o[15] = w15;
        o[16] = w16;
        o[17] = w17;
        o[18] = w18;
        if (c !== 0) {
          o[19] = c;
          out.length++;
        }
        return out;
      };
      if (!Math.imul) {
        comb10MulTo = smallMulTo;
      }
      function bigMulTo(self, num, out) {
        out.negative = num.negative ^ self.negative;
        out.length = self.length + num.length;
        var carry = 0;
        var hncarry = 0;
        for (var k = 0; k < out.length - 1; k++) {
          var ncarry = hncarry;
          hncarry = 0;
          var rword = carry & 67108863;
          var maxJ = Math.min(k, num.length - 1);
          for (var j = Math.max(0, k - self.length + 1); j <= maxJ; j++) {
            var i = k - j;
            var a = self.words[i] | 0;
            var b = num.words[j] | 0;
            var r = a * b;
            var lo = r & 67108863;
            ncarry = ncarry + (r / 67108864 | 0) | 0;
            lo = lo + rword | 0;
            rword = lo & 67108863;
            ncarry = ncarry + (lo >>> 26) | 0;
            hncarry += ncarry >>> 26;
            ncarry &= 67108863;
          }
          out.words[k] = rword;
          carry = ncarry;
          ncarry = hncarry;
        }
        if (carry !== 0) {
          out.words[k] = carry;
        } else {
          out.length--;
        }
        return out.strip();
      }
      function jumboMulTo(self, num, out) {
        var fftm = new FFTM();
        return fftm.mulp(self, num, out);
      }
      BN.prototype.mulTo = function mulTo(num, out) {
        var res;
        var len = this.length + num.length;
        if (this.length === 10 && num.length === 10) {
          res = comb10MulTo(this, num, out);
        } else if (len < 63) {
          res = smallMulTo(this, num, out);
        } else if (len < 1024) {
          res = bigMulTo(this, num, out);
        } else {
          res = jumboMulTo(this, num, out);
        }
        return res;
      };
      function FFTM(x, y) {
        this.x = x;
        this.y = y;
      }
      FFTM.prototype.makeRBT = function makeRBT(N) {
        var t = new Array(N);
        var l = BN.prototype._countBits(N) - 1;
        for (var i = 0; i < N; i++) {
          t[i] = this.revBin(i, l, N);
        }
        return t;
      };
      FFTM.prototype.revBin = function revBin(x, l, N) {
        if (x === 0 || x === N - 1) return x;
        var rb = 0;
        for (var i = 0; i < l; i++) {
          rb |= (x & 1) << l - i - 1;
          x >>= 1;
        }
        return rb;
      };
      FFTM.prototype.permute = function permute(rbt, rws, iws, rtws, itws, N) {
        for (var i = 0; i < N; i++) {
          rtws[i] = rws[rbt[i]];
          itws[i] = iws[rbt[i]];
        }
      };
      FFTM.prototype.transform = function transform(rws, iws, rtws, itws, N, rbt) {
        this.permute(rbt, rws, iws, rtws, itws, N);
        for (var s = 1; s < N; s <<= 1) {
          var l = s << 1;
          var rtwdf = Math.cos(2 * Math.PI / l);
          var itwdf = Math.sin(2 * Math.PI / l);
          for (var p = 0; p < N; p += l) {
            var rtwdf_ = rtwdf;
            var itwdf_ = itwdf;
            for (var j = 0; j < s; j++) {
              var re = rtws[p + j];
              var ie = itws[p + j];
              var ro = rtws[p + j + s];
              var io = itws[p + j + s];
              var rx = rtwdf_ * ro - itwdf_ * io;
              io = rtwdf_ * io + itwdf_ * ro;
              ro = rx;
              rtws[p + j] = re + ro;
              itws[p + j] = ie + io;
              rtws[p + j + s] = re - ro;
              itws[p + j + s] = ie - io;
              if (j !== l) {
                rx = rtwdf * rtwdf_ - itwdf * itwdf_;
                itwdf_ = rtwdf * itwdf_ + itwdf * rtwdf_;
                rtwdf_ = rx;
              }
            }
          }
        }
      };
      FFTM.prototype.guessLen13b = function guessLen13b(n, m) {
        var N = Math.max(m, n) | 1;
        var odd = N & 1;
        var i = 0;
        for (N = N / 2 | 0; N; N = N >>> 1) {
          i++;
        }
        return 1 << i + 1 + odd;
      };
      FFTM.prototype.conjugate = function conjugate(rws, iws, N) {
        if (N <= 1) return;
        for (var i = 0; i < N / 2; i++) {
          var t = rws[i];
          rws[i] = rws[N - i - 1];
          rws[N - i - 1] = t;
          t = iws[i];
          iws[i] = -iws[N - i - 1];
          iws[N - i - 1] = -t;
        }
      };
      FFTM.prototype.normalize13b = function normalize13b(ws, N) {
        var carry = 0;
        for (var i = 0; i < N / 2; i++) {
          var w = Math.round(ws[2 * i + 1] / N) * 8192 + Math.round(ws[2 * i] / N) + carry;
          ws[i] = w & 67108863;
          if (w < 67108864) {
            carry = 0;
          } else {
            carry = w / 67108864 | 0;
          }
        }
        return ws;
      };
      FFTM.prototype.convert13b = function convert13b(ws, len, rws, N) {
        var carry = 0;
        for (var i = 0; i < len; i++) {
          carry = carry + (ws[i] | 0);
          rws[2 * i] = carry & 8191;
          carry = carry >>> 13;
          rws[2 * i + 1] = carry & 8191;
          carry = carry >>> 13;
        }
        for (i = 2 * len; i < N; ++i) {
          rws[i] = 0;
        }
        assert(carry === 0);
        assert((carry & ~8191) === 0);
      };
      FFTM.prototype.stub = function stub(N) {
        var ph = new Array(N);
        for (var i = 0; i < N; i++) {
          ph[i] = 0;
        }
        return ph;
      };
      FFTM.prototype.mulp = function mulp(x, y, out) {
        var N = 2 * this.guessLen13b(x.length, y.length);
        var rbt = this.makeRBT(N);
        var _ = this.stub(N);
        var rws = new Array(N);
        var rwst = new Array(N);
        var iwst = new Array(N);
        var nrws = new Array(N);
        var nrwst = new Array(N);
        var niwst = new Array(N);
        var rmws = out.words;
        rmws.length = N;
        this.convert13b(x.words, x.length, rws, N);
        this.convert13b(y.words, y.length, nrws, N);
        this.transform(rws, _, rwst, iwst, N, rbt);
        this.transform(nrws, _, nrwst, niwst, N, rbt);
        for (var i = 0; i < N; i++) {
          var rx = rwst[i] * nrwst[i] - iwst[i] * niwst[i];
          iwst[i] = rwst[i] * niwst[i] + iwst[i] * nrwst[i];
          rwst[i] = rx;
        }
        this.conjugate(rwst, iwst, N);
        this.transform(rwst, iwst, rmws, _, N, rbt);
        this.conjugate(rmws, _, N);
        this.normalize13b(rmws, N);
        out.negative = x.negative ^ y.negative;
        out.length = x.length + y.length;
        return out.strip();
      };
      BN.prototype.mul = function mul(num) {
        var out = new BN(null);
        out.words = new Array(this.length + num.length);
        return this.mulTo(num, out);
      };
      BN.prototype.mulf = function mulf(num) {
        var out = new BN(null);
        out.words = new Array(this.length + num.length);
        return jumboMulTo(this, num, out);
      };
      BN.prototype.imul = function imul(num) {
        return this.clone().mulTo(num, this);
      };
      BN.prototype.imuln = function imuln(num) {
        assert(typeof num === "number");
        assert(num < 67108864);
        var carry = 0;
        for (var i = 0; i < this.length; i++) {
          var w = (this.words[i] | 0) * num;
          var lo = (w & 67108863) + (carry & 67108863);
          carry >>= 26;
          carry += w / 67108864 | 0;
          carry += lo >>> 26;
          this.words[i] = lo & 67108863;
        }
        if (carry !== 0) {
          this.words[i] = carry;
          this.length++;
        }
        if (num === 0) {
          this.length = 1;
          this._normSign();
        }
        return this;
      };
      BN.prototype.muln = function muln(num) {
        return this.clone().imuln(num);
      };
      BN.prototype.sqr = function sqr() {
        return this.mul(this);
      };
      BN.prototype.isqr = function isqr() {
        return this.imul(this.clone());
      };
      BN.prototype.pow = function pow(num) {
        var w = toBitArray(num);
        if (w.length === 0) return new BN(1);
        var res = this;
        for (var i = 0; i < w.length; i++, res = res.sqr()) {
          if (w[i] !== 0) break;
        }
        if (++i < w.length) {
          for (var q = res.sqr(); i < w.length; i++, q = q.sqr()) {
            if (w[i] === 0) continue;
            res = res.mul(q);
          }
        }
        return res;
      };
      BN.prototype.iushln = function iushln(bits) {
        assert(typeof bits === "number" && bits >= 0);
        var r = bits % 26;
        var s = (bits - r) / 26;
        var carryMask = 67108863 >>> 26 - r << 26 - r;
        var i;
        if (r !== 0) {
          var carry = 0;
          for (i = 0; i < this.length; i++) {
            var newCarry = this.words[i] & carryMask;
            var c = (this.words[i] | 0) - newCarry << r;
            this.words[i] = c | carry;
            carry = newCarry >>> 26 - r;
          }
          if (carry) {
            this.words[i] = carry;
            this.length++;
          }
        }
        if (s !== 0) {
          for (i = this.length - 1; i >= 0; i--) {
            this.words[i + s] = this.words[i];
          }
          for (i = 0; i < s; i++) {
            this.words[i] = 0;
          }
          this.length += s;
        }
        return this.strip();
      };
      BN.prototype.ishln = function ishln(bits) {
        assert(this.negative === 0);
        return this.iushln(bits);
      };
      BN.prototype.iushrn = function iushrn(bits, hint, extended) {
        assert(typeof bits === "number" && bits >= 0);
        var h;
        if (hint) {
          h = (hint - hint % 26) / 26;
        } else {
          h = 0;
        }
        var r = bits % 26;
        var s = Math.min((bits - r) / 26, this.length);
        var mask = 67108863 ^ 67108863 >>> r << r;
        var maskedWords = extended;
        h -= s;
        h = Math.max(0, h);
        if (maskedWords) {
          for (var i = 0; i < s; i++) {
            maskedWords.words[i] = this.words[i];
          }
          maskedWords.length = s;
        }
        if (s === 0) {
        } else if (this.length > s) {
          this.length -= s;
          for (i = 0; i < this.length; i++) {
            this.words[i] = this.words[i + s];
          }
        } else {
          this.words[0] = 0;
          this.length = 1;
        }
        var carry = 0;
        for (i = this.length - 1; i >= 0 && (carry !== 0 || i >= h); i--) {
          var word = this.words[i] | 0;
          this.words[i] = carry << 26 - r | word >>> r;
          carry = word & mask;
        }
        if (maskedWords && carry !== 0) {
          maskedWords.words[maskedWords.length++] = carry;
        }
        if (this.length === 0) {
          this.words[0] = 0;
          this.length = 1;
        }
        return this.strip();
      };
      BN.prototype.ishrn = function ishrn(bits, hint, extended) {
        assert(this.negative === 0);
        return this.iushrn(bits, hint, extended);
      };
      BN.prototype.shln = function shln(bits) {
        return this.clone().ishln(bits);
      };
      BN.prototype.ushln = function ushln(bits) {
        return this.clone().iushln(bits);
      };
      BN.prototype.shrn = function shrn(bits) {
        return this.clone().ishrn(bits);
      };
      BN.prototype.ushrn = function ushrn(bits) {
        return this.clone().iushrn(bits);
      };
      BN.prototype.testn = function testn(bit) {
        assert(typeof bit === "number" && bit >= 0);
        var r = bit % 26;
        var s = (bit - r) / 26;
        var q = 1 << r;
        if (this.length <= s) return false;
        var w = this.words[s];
        return !!(w & q);
      };
      BN.prototype.imaskn = function imaskn(bits) {
        assert(typeof bits === "number" && bits >= 0);
        var r = bits % 26;
        var s = (bits - r) / 26;
        assert(this.negative === 0, "imaskn works only with positive numbers");
        if (this.length <= s) {
          return this;
        }
        if (r !== 0) {
          s++;
        }
        this.length = Math.min(s, this.length);
        if (r !== 0) {
          var mask = 67108863 ^ 67108863 >>> r << r;
          this.words[this.length - 1] &= mask;
        }
        if (this.length === 0) {
          this.words[0] = 0;
          this.length = 1;
        }
        return this.strip();
      };
      BN.prototype.maskn = function maskn(bits) {
        return this.clone().imaskn(bits);
      };
      BN.prototype.iaddn = function iaddn(num) {
        assert(typeof num === "number");
        assert(num < 67108864);
        if (num < 0) return this.isubn(-num);
        if (this.negative !== 0) {
          if (this.length === 1 && (this.words[0] | 0) < num) {
            this.words[0] = num - (this.words[0] | 0);
            this.negative = 0;
            return this;
          }
          this.negative = 0;
          this.isubn(num);
          this.negative = 1;
          return this;
        }
        return this._iaddn(num);
      };
      BN.prototype._iaddn = function _iaddn(num) {
        this.words[0] += num;
        for (var i = 0; i < this.length && this.words[i] >= 67108864; i++) {
          this.words[i] -= 67108864;
          if (i === this.length - 1) {
            this.words[i + 1] = 1;
          } else {
            this.words[i + 1]++;
          }
        }
        this.length = Math.max(this.length, i + 1);
        return this;
      };
      BN.prototype.isubn = function isubn(num) {
        assert(typeof num === "number");
        assert(num < 67108864);
        if (num < 0) return this.iaddn(-num);
        if (this.negative !== 0) {
          this.negative = 0;
          this.iaddn(num);
          this.negative = 1;
          return this;
        }
        this.words[0] -= num;
        if (this.length === 1 && this.words[0] < 0) {
          this.words[0] = -this.words[0];
          this.negative = 1;
        } else {
          for (var i = 0; i < this.length && this.words[i] < 0; i++) {
            this.words[i] += 67108864;
            this.words[i + 1] -= 1;
          }
        }
        return this.strip();
      };
      BN.prototype.addn = function addn(num) {
        return this.clone().iaddn(num);
      };
      BN.prototype.subn = function subn(num) {
        return this.clone().isubn(num);
      };
      BN.prototype.iabs = function iabs() {
        this.negative = 0;
        return this;
      };
      BN.prototype.abs = function abs() {
        return this.clone().iabs();
      };
      BN.prototype._ishlnsubmul = function _ishlnsubmul(num, mul, shift) {
        var len = num.length + shift;
        var i;
        this._expand(len);
        var w;
        var carry = 0;
        for (i = 0; i < num.length; i++) {
          w = (this.words[i + shift] | 0) + carry;
          var right = (num.words[i] | 0) * mul;
          w -= right & 67108863;
          carry = (w >> 26) - (right / 67108864 | 0);
          this.words[i + shift] = w & 67108863;
        }
        for (; i < this.length - shift; i++) {
          w = (this.words[i + shift] | 0) + carry;
          carry = w >> 26;
          this.words[i + shift] = w & 67108863;
        }
        if (carry === 0) return this.strip();
        assert(carry === -1);
        carry = 0;
        for (i = 0; i < this.length; i++) {
          w = -(this.words[i] | 0) + carry;
          carry = w >> 26;
          this.words[i] = w & 67108863;
        }
        this.negative = 1;
        return this.strip();
      };
      BN.prototype._wordDiv = function _wordDiv(num, mode) {
        var shift = this.length - num.length;
        var a = this.clone();
        var b = num;
        var bhi = b.words[b.length - 1] | 0;
        var bhiBits = this._countBits(bhi);
        shift = 26 - bhiBits;
        if (shift !== 0) {
          b = b.ushln(shift);
          a.iushln(shift);
          bhi = b.words[b.length - 1] | 0;
        }
        var m = a.length - b.length;
        var q;
        if (mode !== "mod") {
          q = new BN(null);
          q.length = m + 1;
          q.words = new Array(q.length);
          for (var i = 0; i < q.length; i++) {
            q.words[i] = 0;
          }
        }
        var diff = a.clone()._ishlnsubmul(b, 1, m);
        if (diff.negative === 0) {
          a = diff;
          if (q) {
            q.words[m] = 1;
          }
        }
        for (var j = m - 1; j >= 0; j--) {
          var qj = (a.words[b.length + j] | 0) * 67108864 + (a.words[b.length + j - 1] | 0);
          qj = Math.min(qj / bhi | 0, 67108863);
          a._ishlnsubmul(b, qj, j);
          while (a.negative !== 0) {
            qj--;
            a.negative = 0;
            a._ishlnsubmul(b, 1, j);
            if (!a.isZero()) {
              a.negative ^= 1;
            }
          }
          if (q) {
            q.words[j] = qj;
          }
        }
        if (q) {
          q.strip();
        }
        a.strip();
        if (mode !== "div" && shift !== 0) {
          a.iushrn(shift);
        }
        return {
          div: q || null,
          mod: a
        };
      };
      BN.prototype.divmod = function divmod(num, mode, positive) {
        assert(!num.isZero());
        if (this.isZero()) {
          return {
            div: new BN(0),
            mod: new BN(0)
          };
        }
        var div, mod, res;
        if (this.negative !== 0 && num.negative === 0) {
          res = this.neg().divmod(num, mode);
          if (mode !== "mod") {
            div = res.div.neg();
          }
          if (mode !== "div") {
            mod = res.mod.neg();
            if (positive && mod.negative !== 0) {
              mod.iadd(num);
            }
          }
          return {
            div,
            mod
          };
        }
        if (this.negative === 0 && num.negative !== 0) {
          res = this.divmod(num.neg(), mode);
          if (mode !== "mod") {
            div = res.div.neg();
          }
          return {
            div,
            mod: res.mod
          };
        }
        if ((this.negative & num.negative) !== 0) {
          res = this.neg().divmod(num.neg(), mode);
          if (mode !== "div") {
            mod = res.mod.neg();
            if (positive && mod.negative !== 0) {
              mod.isub(num);
            }
          }
          return {
            div: res.div,
            mod
          };
        }
        if (num.length > this.length || this.cmp(num) < 0) {
          return {
            div: new BN(0),
            mod: this
          };
        }
        if (num.length === 1) {
          if (mode === "div") {
            return {
              div: this.divn(num.words[0]),
              mod: null
            };
          }
          if (mode === "mod") {
            return {
              div: null,
              mod: new BN(this.modn(num.words[0]))
            };
          }
          return {
            div: this.divn(num.words[0]),
            mod: new BN(this.modn(num.words[0]))
          };
        }
        return this._wordDiv(num, mode);
      };
      BN.prototype.div = function div(num) {
        return this.divmod(num, "div", false).div;
      };
      BN.prototype.mod = function mod(num) {
        return this.divmod(num, "mod", false).mod;
      };
      BN.prototype.umod = function umod(num) {
        return this.divmod(num, "mod", true).mod;
      };
      BN.prototype.divRound = function divRound(num) {
        var dm = this.divmod(num);
        if (dm.mod.isZero()) return dm.div;
        var mod = dm.mod.abs();
        var half = num.abs().iushrn(1);
        var r2 = num.words[0] & 1;
        var cmp = mod.cmp(half);
        if (cmp < 0 || r2 === 1 && cmp === 0) return dm.div;
        var up = new BN(1);
        up.negative = this.negative ^ num.negative;
        return dm.div.iadd(up);
      };
      BN.prototype.modn = function modn(num) {
        assert(num <= 67108863);
        var p = (1 << 26) % num;
        var acc = 0;
        for (var i = this.length - 1; i >= 0; i--) {
          acc = (p * acc + (this.words[i] | 0)) % num;
        }
        return acc;
      };
      BN.prototype.idivn = function idivn(num) {
        assert(num <= 67108863);
        var carry = 0;
        for (var i = this.length - 1; i >= 0; i--) {
          var w = (this.words[i] | 0) + carry * 67108864;
          this.words[i] = w / num | 0;
          carry = w % num;
        }
        return this.strip();
      };
      BN.prototype.divn = function divn(num) {
        return this.clone().idivn(num);
      };
      BN.prototype.egcd = function egcd(p) {
        assert(p.negative === 0);
        assert(!p.isZero());
        var x = this;
        var y = p.clone();
        if (x.negative !== 0) {
          x = x.umod(p);
        } else {
          x = x.clone();
        }
        var A = new BN(1);
        var B = new BN(0);
        var C = new BN(0);
        var D = new BN(1);
        var g = 0;
        while (x.isEven() && y.isEven()) {
          x.iushrn(1);
          y.iushrn(1);
          ++g;
        }
        var yp = y.clone();
        var xp = x.clone();
        while (!x.isZero()) {
          for (var i = 0, im = 1; (x.words[0] & im) === 0 && i < 26; ++i, im <<= 1) ;
          if (i > 0) {
            x.iushrn(i);
            while (i-- > 0) {
              if (A.isOdd() || B.isOdd()) {
                A.iadd(yp);
                B.isub(xp);
              }
              A.iushrn(1);
              B.iushrn(1);
            }
          }
          for (var j = 0, jm = 1; (y.words[0] & jm) === 0 && j < 26; ++j, jm <<= 1) ;
          if (j > 0) {
            y.iushrn(j);
            while (j-- > 0) {
              if (C.isOdd() || D.isOdd()) {
                C.iadd(yp);
                D.isub(xp);
              }
              C.iushrn(1);
              D.iushrn(1);
            }
          }
          if (x.cmp(y) >= 0) {
            x.isub(y);
            A.isub(C);
            B.isub(D);
          } else {
            y.isub(x);
            C.isub(A);
            D.isub(B);
          }
        }
        return {
          a: C,
          b: D,
          gcd: y.iushln(g)
        };
      };
      BN.prototype._invmp = function _invmp(p) {
        assert(p.negative === 0);
        assert(!p.isZero());
        var a = this;
        var b = p.clone();
        if (a.negative !== 0) {
          a = a.umod(p);
        } else {
          a = a.clone();
        }
        var x1 = new BN(1);
        var x2 = new BN(0);
        var delta = b.clone();
        while (a.cmpn(1) > 0 && b.cmpn(1) > 0) {
          for (var i = 0, im = 1; (a.words[0] & im) === 0 && i < 26; ++i, im <<= 1) ;
          if (i > 0) {
            a.iushrn(i);
            while (i-- > 0) {
              if (x1.isOdd()) {
                x1.iadd(delta);
              }
              x1.iushrn(1);
            }
          }
          for (var j = 0, jm = 1; (b.words[0] & jm) === 0 && j < 26; ++j, jm <<= 1) ;
          if (j > 0) {
            b.iushrn(j);
            while (j-- > 0) {
              if (x2.isOdd()) {
                x2.iadd(delta);
              }
              x2.iushrn(1);
            }
          }
          if (a.cmp(b) >= 0) {
            a.isub(b);
            x1.isub(x2);
          } else {
            b.isub(a);
            x2.isub(x1);
          }
        }
        var res;
        if (a.cmpn(1) === 0) {
          res = x1;
        } else {
          res = x2;
        }
        if (res.cmpn(0) < 0) {
          res.iadd(p);
        }
        return res;
      };
      BN.prototype.gcd = function gcd(num) {
        if (this.isZero()) return num.abs();
        if (num.isZero()) return this.abs();
        var a = this.clone();
        var b = num.clone();
        a.negative = 0;
        b.negative = 0;
        for (var shift = 0; a.isEven() && b.isEven(); shift++) {
          a.iushrn(1);
          b.iushrn(1);
        }
        do {
          while (a.isEven()) {
            a.iushrn(1);
          }
          while (b.isEven()) {
            b.iushrn(1);
          }
          var r = a.cmp(b);
          if (r < 0) {
            var t = a;
            a = b;
            b = t;
          } else if (r === 0 || b.cmpn(1) === 0) {
            break;
          }
          a.isub(b);
        } while (true);
        return b.iushln(shift);
      };
      BN.prototype.invm = function invm(num) {
        return this.egcd(num).a.umod(num);
      };
      BN.prototype.isEven = function isEven() {
        return (this.words[0] & 1) === 0;
      };
      BN.prototype.isOdd = function isOdd() {
        return (this.words[0] & 1) === 1;
      };
      BN.prototype.andln = function andln(num) {
        return this.words[0] & num;
      };
      BN.prototype.bincn = function bincn(bit) {
        assert(typeof bit === "number");
        var r = bit % 26;
        var s = (bit - r) / 26;
        var q = 1 << r;
        if (this.length <= s) {
          this._expand(s + 1);
          this.words[s] |= q;
          return this;
        }
        var carry = q;
        for (var i = s; carry !== 0 && i < this.length; i++) {
          var w = this.words[i] | 0;
          w += carry;
          carry = w >>> 26;
          w &= 67108863;
          this.words[i] = w;
        }
        if (carry !== 0) {
          this.words[i] = carry;
          this.length++;
        }
        return this;
      };
      BN.prototype.isZero = function isZero() {
        return this.length === 1 && this.words[0] === 0;
      };
      BN.prototype.cmpn = function cmpn(num) {
        var negative = num < 0;
        if (this.negative !== 0 && !negative) return -1;
        if (this.negative === 0 && negative) return 1;
        this.strip();
        var res;
        if (this.length > 1) {
          res = 1;
        } else {
          if (negative) {
            num = -num;
          }
          assert(num <= 67108863, "Number is too big");
          var w = this.words[0] | 0;
          res = w === num ? 0 : w < num ? -1 : 1;
        }
        if (this.negative !== 0) return -res | 0;
        return res;
      };
      BN.prototype.cmp = function cmp(num) {
        if (this.negative !== 0 && num.negative === 0) return -1;
        if (this.negative === 0 && num.negative !== 0) return 1;
        var res = this.ucmp(num);
        if (this.negative !== 0) return -res | 0;
        return res;
      };
      BN.prototype.ucmp = function ucmp(num) {
        if (this.length > num.length) return 1;
        if (this.length < num.length) return -1;
        var res = 0;
        for (var i = this.length - 1; i >= 0; i--) {
          var a = this.words[i] | 0;
          var b = num.words[i] | 0;
          if (a === b) continue;
          if (a < b) {
            res = -1;
          } else if (a > b) {
            res = 1;
          }
          break;
        }
        return res;
      };
      BN.prototype.gtn = function gtn(num) {
        return this.cmpn(num) === 1;
      };
      BN.prototype.gt = function gt(num) {
        return this.cmp(num) === 1;
      };
      BN.prototype.gten = function gten(num) {
        return this.cmpn(num) >= 0;
      };
      BN.prototype.gte = function gte(num) {
        return this.cmp(num) >= 0;
      };
      BN.prototype.ltn = function ltn(num) {
        return this.cmpn(num) === -1;
      };
      BN.prototype.lt = function lt(num) {
        return this.cmp(num) === -1;
      };
      BN.prototype.lten = function lten(num) {
        return this.cmpn(num) <= 0;
      };
      BN.prototype.lte = function lte(num) {
        return this.cmp(num) <= 0;
      };
      BN.prototype.eqn = function eqn(num) {
        return this.cmpn(num) === 0;
      };
      BN.prototype.eq = function eq(num) {
        return this.cmp(num) === 0;
      };
      BN.red = function red(num) {
        return new Red(num);
      };
      BN.prototype.toRed = function toRed(ctx) {
        assert(!this.red, "Already a number in reduction context");
        assert(this.negative === 0, "red works only with positives");
        return ctx.convertTo(this)._forceRed(ctx);
      };
      BN.prototype.fromRed = function fromRed() {
        assert(this.red, "fromRed works only with numbers in reduction context");
        return this.red.convertFrom(this);
      };
      BN.prototype._forceRed = function _forceRed(ctx) {
        this.red = ctx;
        return this;
      };
      BN.prototype.forceRed = function forceRed(ctx) {
        assert(!this.red, "Already a number in reduction context");
        return this._forceRed(ctx);
      };
      BN.prototype.redAdd = function redAdd(num) {
        assert(this.red, "redAdd works only with red numbers");
        return this.red.add(this, num);
      };
      BN.prototype.redIAdd = function redIAdd(num) {
        assert(this.red, "redIAdd works only with red numbers");
        return this.red.iadd(this, num);
      };
      BN.prototype.redSub = function redSub(num) {
        assert(this.red, "redSub works only with red numbers");
        return this.red.sub(this, num);
      };
      BN.prototype.redISub = function redISub(num) {
        assert(this.red, "redISub works only with red numbers");
        return this.red.isub(this, num);
      };
      BN.prototype.redShl = function redShl(num) {
        assert(this.red, "redShl works only with red numbers");
        return this.red.shl(this, num);
      };
      BN.prototype.redMul = function redMul(num) {
        assert(this.red, "redMul works only with red numbers");
        this.red._verify2(this, num);
        return this.red.mul(this, num);
      };
      BN.prototype.redIMul = function redIMul(num) {
        assert(this.red, "redMul works only with red numbers");
        this.red._verify2(this, num);
        return this.red.imul(this, num);
      };
      BN.prototype.redSqr = function redSqr() {
        assert(this.red, "redSqr works only with red numbers");
        this.red._verify1(this);
        return this.red.sqr(this);
      };
      BN.prototype.redISqr = function redISqr() {
        assert(this.red, "redISqr works only with red numbers");
        this.red._verify1(this);
        return this.red.isqr(this);
      };
      BN.prototype.redSqrt = function redSqrt() {
        assert(this.red, "redSqrt works only with red numbers");
        this.red._verify1(this);
        return this.red.sqrt(this);
      };
      BN.prototype.redInvm = function redInvm() {
        assert(this.red, "redInvm works only with red numbers");
        this.red._verify1(this);
        return this.red.invm(this);
      };
      BN.prototype.redNeg = function redNeg() {
        assert(this.red, "redNeg works only with red numbers");
        this.red._verify1(this);
        return this.red.neg(this);
      };
      BN.prototype.redPow = function redPow(num) {
        assert(this.red && !num.red, "redPow(normalNum)");
        this.red._verify1(this);
        return this.red.pow(this, num);
      };
      var primes = {
        k256: null,
        p224: null,
        p192: null,
        p25519: null
      };
      function MPrime(name, p) {
        this.name = name;
        this.p = new BN(p, 16);
        this.n = this.p.bitLength();
        this.k = new BN(1).iushln(this.n).isub(this.p);
        this.tmp = this._tmp();
      }
      MPrime.prototype._tmp = function _tmp() {
        var tmp = new BN(null);
        tmp.words = new Array(Math.ceil(this.n / 13));
        return tmp;
      };
      MPrime.prototype.ireduce = function ireduce(num) {
        var r = num;
        var rlen;
        do {
          this.split(r, this.tmp);
          r = this.imulK(r);
          r = r.iadd(this.tmp);
          rlen = r.bitLength();
        } while (rlen > this.n);
        var cmp = rlen < this.n ? -1 : r.ucmp(this.p);
        if (cmp === 0) {
          r.words[0] = 0;
          r.length = 1;
        } else if (cmp > 0) {
          r.isub(this.p);
        } else {
          if (r.strip !== void 0) {
            r.strip();
          } else {
            r._strip();
          }
        }
        return r;
      };
      MPrime.prototype.split = function split(input, out) {
        input.iushrn(this.n, 0, out);
      };
      MPrime.prototype.imulK = function imulK(num) {
        return num.imul(this.k);
      };
      function K256() {
        MPrime.call(
          this,
          "k256",
          "ffffffff ffffffff ffffffff ffffffff ffffffff ffffffff fffffffe fffffc2f"
        );
      }
      inherits(K256, MPrime);
      K256.prototype.split = function split(input, output) {
        var mask = 4194303;
        var outLen = Math.min(input.length, 9);
        for (var i = 0; i < outLen; i++) {
          output.words[i] = input.words[i];
        }
        output.length = outLen;
        if (input.length <= 9) {
          input.words[0] = 0;
          input.length = 1;
          return;
        }
        var prev = input.words[9];
        output.words[output.length++] = prev & mask;
        for (i = 10; i < input.length; i++) {
          var next = input.words[i] | 0;
          input.words[i - 10] = (next & mask) << 4 | prev >>> 22;
          prev = next;
        }
        prev >>>= 22;
        input.words[i - 10] = prev;
        if (prev === 0 && input.length > 10) {
          input.length -= 10;
        } else {
          input.length -= 9;
        }
      };
      K256.prototype.imulK = function imulK(num) {
        num.words[num.length] = 0;
        num.words[num.length + 1] = 0;
        num.length += 2;
        var lo = 0;
        for (var i = 0; i < num.length; i++) {
          var w = num.words[i] | 0;
          lo += w * 977;
          num.words[i] = lo & 67108863;
          lo = w * 64 + (lo / 67108864 | 0);
        }
        if (num.words[num.length - 1] === 0) {
          num.length--;
          if (num.words[num.length - 1] === 0) {
            num.length--;
          }
        }
        return num;
      };
      function P224() {
        MPrime.call(
          this,
          "p224",
          "ffffffff ffffffff ffffffff ffffffff 00000000 00000000 00000001"
        );
      }
      inherits(P224, MPrime);
      function P192() {
        MPrime.call(
          this,
          "p192",
          "ffffffff ffffffff ffffffff fffffffe ffffffff ffffffff"
        );
      }
      inherits(P192, MPrime);
      function P25519() {
        MPrime.call(
          this,
          "25519",
          "7fffffffffffffff ffffffffffffffff ffffffffffffffff ffffffffffffffed"
        );
      }
      inherits(P25519, MPrime);
      P25519.prototype.imulK = function imulK(num) {
        var carry = 0;
        for (var i = 0; i < num.length; i++) {
          var hi = (num.words[i] | 0) * 19 + carry;
          var lo = hi & 67108863;
          hi >>>= 26;
          num.words[i] = lo;
          carry = hi;
        }
        if (carry !== 0) {
          num.words[num.length++] = carry;
        }
        return num;
      };
      BN._prime = function prime(name) {
        if (primes[name]) return primes[name];
        var prime2;
        if (name === "k256") {
          prime2 = new K256();
        } else if (name === "p224") {
          prime2 = new P224();
        } else if (name === "p192") {
          prime2 = new P192();
        } else if (name === "p25519") {
          prime2 = new P25519();
        } else {
          throw new Error("Unknown prime " + name);
        }
        primes[name] = prime2;
        return prime2;
      };
      function Red(m) {
        if (typeof m === "string") {
          var prime = BN._prime(m);
          this.m = prime.p;
          this.prime = prime;
        } else {
          assert(m.gtn(1), "modulus must be greater than 1");
          this.m = m;
          this.prime = null;
        }
      }
      Red.prototype._verify1 = function _verify1(a) {
        assert(a.negative === 0, "red works only with positives");
        assert(a.red, "red works only with red numbers");
      };
      Red.prototype._verify2 = function _verify2(a, b) {
        assert((a.negative | b.negative) === 0, "red works only with positives");
        assert(
          a.red && a.red === b.red,
          "red works only with red numbers"
        );
      };
      Red.prototype.imod = function imod(a) {
        if (this.prime) return this.prime.ireduce(a)._forceRed(this);
        return a.umod(this.m)._forceRed(this);
      };
      Red.prototype.neg = function neg(a) {
        if (a.isZero()) {
          return a.clone();
        }
        return this.m.sub(a)._forceRed(this);
      };
      Red.prototype.add = function add(a, b) {
        this._verify2(a, b);
        var res = a.add(b);
        if (res.cmp(this.m) >= 0) {
          res.isub(this.m);
        }
        return res._forceRed(this);
      };
      Red.prototype.iadd = function iadd(a, b) {
        this._verify2(a, b);
        var res = a.iadd(b);
        if (res.cmp(this.m) >= 0) {
          res.isub(this.m);
        }
        return res;
      };
      Red.prototype.sub = function sub(a, b) {
        this._verify2(a, b);
        var res = a.sub(b);
        if (res.cmpn(0) < 0) {
          res.iadd(this.m);
        }
        return res._forceRed(this);
      };
      Red.prototype.isub = function isub(a, b) {
        this._verify2(a, b);
        var res = a.isub(b);
        if (res.cmpn(0) < 0) {
          res.iadd(this.m);
        }
        return res;
      };
      Red.prototype.shl = function shl(a, num) {
        this._verify1(a);
        return this.imod(a.ushln(num));
      };
      Red.prototype.imul = function imul(a, b) {
        this._verify2(a, b);
        return this.imod(a.imul(b));
      };
      Red.prototype.mul = function mul(a, b) {
        this._verify2(a, b);
        return this.imod(a.mul(b));
      };
      Red.prototype.isqr = function isqr(a) {
        return this.imul(a, a.clone());
      };
      Red.prototype.sqr = function sqr(a) {
        return this.mul(a, a);
      };
      Red.prototype.sqrt = function sqrt(a) {
        if (a.isZero()) return a.clone();
        var mod3 = this.m.andln(3);
        assert(mod3 % 2 === 1);
        if (mod3 === 3) {
          var pow = this.m.add(new BN(1)).iushrn(2);
          return this.pow(a, pow);
        }
        var q = this.m.subn(1);
        var s = 0;
        while (!q.isZero() && q.andln(1) === 0) {
          s++;
          q.iushrn(1);
        }
        assert(!q.isZero());
        var one = new BN(1).toRed(this);
        var nOne = one.redNeg();
        var lpow = this.m.subn(1).iushrn(1);
        var z = this.m.bitLength();
        z = new BN(2 * z * z).toRed(this);
        while (this.pow(z, lpow).cmp(nOne) !== 0) {
          z.redIAdd(nOne);
        }
        var c = this.pow(z, q);
        var r = this.pow(a, q.addn(1).iushrn(1));
        var t = this.pow(a, q);
        var m = s;
        while (t.cmp(one) !== 0) {
          var tmp = t;
          for (var i = 0; tmp.cmp(one) !== 0; i++) {
            tmp = tmp.redSqr();
          }
          assert(i < m);
          var b = this.pow(c, new BN(1).iushln(m - i - 1));
          r = r.redMul(b);
          c = b.redSqr();
          t = t.redMul(c);
          m = i;
        }
        return r;
      };
      Red.prototype.invm = function invm(a) {
        var inv = a._invmp(this.m);
        if (inv.negative !== 0) {
          inv.negative = 0;
          return this.imod(inv).redNeg();
        } else {
          return this.imod(inv);
        }
      };
      Red.prototype.pow = function pow(a, num) {
        if (num.isZero()) return new BN(1).toRed(this);
        if (num.cmpn(1) === 0) return a.clone();
        var windowSize = 4;
        var wnd = new Array(1 << windowSize);
        wnd[0] = new BN(1).toRed(this);
        wnd[1] = a;
        for (var i = 2; i < wnd.length; i++) {
          wnd[i] = this.mul(wnd[i - 1], a);
        }
        var res = wnd[0];
        var current = 0;
        var currentLen = 0;
        var start = num.bitLength() % 26;
        if (start === 0) {
          start = 26;
        }
        for (i = num.length - 1; i >= 0; i--) {
          var word = num.words[i];
          for (var j = start - 1; j >= 0; j--) {
            var bit = word >> j & 1;
            if (res !== wnd[0]) {
              res = this.sqr(res);
            }
            if (bit === 0 && current === 0) {
              currentLen = 0;
              continue;
            }
            current <<= 1;
            current |= bit;
            currentLen++;
            if (currentLen !== windowSize && (i !== 0 || j !== 0)) continue;
            res = this.mul(res, wnd[current]);
            currentLen = 0;
            current = 0;
          }
          start = 26;
        }
        return res;
      };
      Red.prototype.convertTo = function convertTo(num) {
        var r = num.umod(this.m);
        return r === num ? r.clone() : r;
      };
      Red.prototype.convertFrom = function convertFrom(num) {
        var res = num.clone();
        res.red = null;
        return res;
      };
      BN.mont = function mont(num) {
        return new Mont(num);
      };
      function Mont(m) {
        Red.call(this, m);
        this.shift = this.m.bitLength();
        if (this.shift % 26 !== 0) {
          this.shift += 26 - this.shift % 26;
        }
        this.r = new BN(1).iushln(this.shift);
        this.r2 = this.imod(this.r.sqr());
        this.rinv = this.r._invmp(this.m);
        this.minv = this.rinv.mul(this.r).isubn(1).div(this.m);
        this.minv = this.minv.umod(this.r);
        this.minv = this.r.sub(this.minv);
      }
      inherits(Mont, Red);
      Mont.prototype.convertTo = function convertTo(num) {
        return this.imod(num.ushln(this.shift));
      };
      Mont.prototype.convertFrom = function convertFrom(num) {
        var r = this.imod(num.mul(this.rinv));
        r.red = null;
        return r;
      };
      Mont.prototype.imul = function imul(a, b) {
        if (a.isZero() || b.isZero()) {
          a.words[0] = 0;
          a.length = 1;
          return a;
        }
        var t = a.imul(b);
        var c = t.maskn(this.shift).mul(this.minv).imaskn(this.shift).mul(this.m);
        var u = t.isub(c).iushrn(this.shift);
        var res = u;
        if (u.cmp(this.m) >= 0) {
          res = u.isub(this.m);
        } else if (u.cmpn(0) < 0) {
          res = u.iadd(this.m);
        }
        return res._forceRed(this);
      };
      Mont.prototype.mul = function mul(a, b) {
        if (a.isZero() || b.isZero()) return new BN(0)._forceRed(this);
        var t = a.mul(b);
        var c = t.maskn(this.shift).mul(this.minv).imaskn(this.shift).mul(this.m);
        var u = t.isub(c).iushrn(this.shift);
        var res = u;
        if (u.cmp(this.m) >= 0) {
          res = u.isub(this.m);
        } else if (u.cmpn(0) < 0) {
          res = u.iadd(this.m);
        }
        return res._forceRed(this);
      };
      Mont.prototype.invm = function invm(a) {
        var res = this.imod(a._invmp(this.m).mul(this.r2));
        return res._forceRed(this);
      };
    })(typeof module === "undefined" || module, exports);
  }
});

// ../../node_modules/inherits/inherits_browser.js
var require_inherits_browser = __commonJS({
  "../../node_modules/inherits/inherits_browser.js"(exports, module) {
    if (typeof Object.create === "function") {
      module.exports = function inherits(ctor, superCtor) {
        if (superCtor) {
          ctor.super_ = superCtor;
          ctor.prototype = Object.create(superCtor.prototype, {
            constructor: {
              value: ctor,
              enumerable: false,
              writable: true,
              configurable: true
            }
          });
        }
      };
    } else {
      module.exports = function inherits(ctor, superCtor) {
        if (superCtor) {
          ctor.super_ = superCtor;
          var TempCtor = function() {
          };
          TempCtor.prototype = superCtor.prototype;
          ctor.prototype = new TempCtor();
          ctor.prototype.constructor = ctor;
        }
      };
    }
  }
});

// ../../node_modules/inherits/inherits.js
var require_inherits = __commonJS({
  "../../node_modules/inherits/inherits.js"(exports, module) {
    try {
      util = __require("util");
      if (typeof util.inherits !== "function") throw "";
      module.exports = util.inherits;
    } catch (e) {
      module.exports = require_inherits_browser();
    }
    var util;
  }
});

// ../../node_modules/safer-buffer/safer.js
var require_safer = __commonJS({
  "../../node_modules/safer-buffer/safer.js"(exports, module) {
    "use strict";
    var buffer = __require("buffer");
    var Buffer2 = buffer.Buffer;
    var safer = {};
    var key;
    for (key in buffer) {
      if (!buffer.hasOwnProperty(key)) continue;
      if (key === "SlowBuffer" || key === "Buffer") continue;
      safer[key] = buffer[key];
    }
    var Safer = safer.Buffer = {};
    for (key in Buffer2) {
      if (!Buffer2.hasOwnProperty(key)) continue;
      if (key === "allocUnsafe" || key === "allocUnsafeSlow") continue;
      Safer[key] = Buffer2[key];
    }
    safer.Buffer.prototype = Buffer2.prototype;
    if (!Safer.from || Safer.from === Uint8Array.from) {
      Safer.from = function(value, encodingOrOffset, length) {
        if (typeof value === "number") {
          throw new TypeError('The "value" argument must not be of type number. Received type ' + typeof value);
        }
        if (value && typeof value.length === "undefined") {
          throw new TypeError("The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof value);
        }
        return Buffer2(value, encodingOrOffset, length);
      };
    }
    if (!Safer.alloc) {
      Safer.alloc = function(size, fill, encoding) {
        if (typeof size !== "number") {
          throw new TypeError('The "size" argument must be of type number. Received type ' + typeof size);
        }
        if (size < 0 || size >= 2 * (1 << 30)) {
          throw new RangeError('The value "' + size + '" is invalid for option "size"');
        }
        var buf = Buffer2(size);
        if (!fill || fill.length === 0) {
          buf.fill(0);
        } else if (typeof encoding === "string") {
          buf.fill(fill, encoding);
        } else {
          buf.fill(fill);
        }
        return buf;
      };
    }
    if (!safer.kStringMaxLength) {
      try {
        safer.kStringMaxLength = process.binding("buffer").kStringMaxLength;
      } catch (e) {
      }
    }
    if (!safer.constants) {
      safer.constants = {
        MAX_LENGTH: safer.kMaxLength
      };
      if (safer.kStringMaxLength) {
        safer.constants.MAX_STRING_LENGTH = safer.kStringMaxLength;
      }
    }
    module.exports = safer;
  }
});

// ../../node_modules/asn1.js/lib/asn1/base/reporter.js
var require_reporter = __commonJS({
  "../../node_modules/asn1.js/lib/asn1/base/reporter.js"(exports) {
    "use strict";
    var inherits = require_inherits();
    function Reporter(options) {
      this._reporterState = {
        obj: null,
        path: [],
        options: options || {},
        errors: []
      };
    }
    exports.Reporter = Reporter;
    Reporter.prototype.isError = function isError(obj) {
      return obj instanceof ReporterError;
    };
    Reporter.prototype.save = function save() {
      const state = this._reporterState;
      return { obj: state.obj, pathLen: state.path.length };
    };
    Reporter.prototype.restore = function restore(data) {
      const state = this._reporterState;
      state.obj = data.obj;
      state.path = state.path.slice(0, data.pathLen);
    };
    Reporter.prototype.enterKey = function enterKey(key) {
      return this._reporterState.path.push(key);
    };
    Reporter.prototype.exitKey = function exitKey(index) {
      const state = this._reporterState;
      state.path = state.path.slice(0, index - 1);
    };
    Reporter.prototype.leaveKey = function leaveKey(index, key, value) {
      const state = this._reporterState;
      this.exitKey(index);
      if (state.obj !== null)
        state.obj[key] = value;
    };
    Reporter.prototype.path = function path4() {
      return this._reporterState.path.join("/");
    };
    Reporter.prototype.enterObject = function enterObject() {
      const state = this._reporterState;
      const prev = state.obj;
      state.obj = {};
      return prev;
    };
    Reporter.prototype.leaveObject = function leaveObject(prev) {
      const state = this._reporterState;
      const now = state.obj;
      state.obj = prev;
      return now;
    };
    Reporter.prototype.error = function error(msg) {
      let err;
      const state = this._reporterState;
      const inherited = msg instanceof ReporterError;
      if (inherited) {
        err = msg;
      } else {
        err = new ReporterError(state.path.map(function(elem) {
          return "[" + JSON.stringify(elem) + "]";
        }).join(""), msg.message || msg, msg.stack);
      }
      if (!state.options.partial)
        throw err;
      if (!inherited)
        state.errors.push(err);
      return err;
    };
    Reporter.prototype.wrapResult = function wrapResult(result) {
      const state = this._reporterState;
      if (!state.options.partial)
        return result;
      return {
        result: this.isError(result) ? null : result,
        errors: state.errors
      };
    };
    function ReporterError(path4, msg) {
      this.path = path4;
      this.rethrow(msg);
    }
    inherits(ReporterError, Error);
    ReporterError.prototype.rethrow = function rethrow(msg) {
      this.message = msg + " at: " + (this.path || "(shallow)");
      if (Error.captureStackTrace)
        Error.captureStackTrace(this, ReporterError);
      if (!this.stack) {
        try {
          throw new Error(this.message);
        } catch (e) {
          this.stack = e.stack;
        }
      }
      return this;
    };
  }
});

// ../../node_modules/asn1.js/lib/asn1/base/buffer.js
var require_buffer = __commonJS({
  "../../node_modules/asn1.js/lib/asn1/base/buffer.js"(exports) {
    "use strict";
    var inherits = require_inherits();
    var Reporter = require_reporter().Reporter;
    var Buffer2 = require_safer().Buffer;
    function DecoderBuffer(base, options) {
      Reporter.call(this, options);
      if (!Buffer2.isBuffer(base)) {
        this.error("Input not Buffer");
        return;
      }
      this.base = base;
      this.offset = 0;
      this.length = base.length;
    }
    inherits(DecoderBuffer, Reporter);
    exports.DecoderBuffer = DecoderBuffer;
    DecoderBuffer.isDecoderBuffer = function isDecoderBuffer(data) {
      if (data instanceof DecoderBuffer) {
        return true;
      }
      const isCompatible = typeof data === "object" && Buffer2.isBuffer(data.base) && data.constructor.name === "DecoderBuffer" && typeof data.offset === "number" && typeof data.length === "number" && typeof data.save === "function" && typeof data.restore === "function" && typeof data.isEmpty === "function" && typeof data.readUInt8 === "function" && typeof data.skip === "function" && typeof data.raw === "function";
      return isCompatible;
    };
    DecoderBuffer.prototype.save = function save() {
      return { offset: this.offset, reporter: Reporter.prototype.save.call(this) };
    };
    DecoderBuffer.prototype.restore = function restore(save) {
      const res = new DecoderBuffer(this.base);
      res.offset = save.offset;
      res.length = this.offset;
      this.offset = save.offset;
      Reporter.prototype.restore.call(this, save.reporter);
      return res;
    };
    DecoderBuffer.prototype.isEmpty = function isEmpty() {
      return this.offset === this.length;
    };
    DecoderBuffer.prototype.readUInt8 = function readUInt8(fail) {
      if (this.offset + 1 <= this.length)
        return this.base.readUInt8(this.offset++, true);
      else
        return this.error(fail || "DecoderBuffer overrun");
    };
    DecoderBuffer.prototype.skip = function skip(bytes, fail) {
      if (!(this.offset + bytes <= this.length))
        return this.error(fail || "DecoderBuffer overrun");
      const res = new DecoderBuffer(this.base);
      res._reporterState = this._reporterState;
      res.offset = this.offset;
      res.length = this.offset + bytes;
      this.offset += bytes;
      return res;
    };
    DecoderBuffer.prototype.raw = function raw(save) {
      return this.base.slice(save ? save.offset : this.offset, this.length);
    };
    function EncoderBuffer(value, reporter) {
      if (Array.isArray(value)) {
        this.length = 0;
        this.value = value.map(function(item) {
          if (!EncoderBuffer.isEncoderBuffer(item))
            item = new EncoderBuffer(item, reporter);
          this.length += item.length;
          return item;
        }, this);
      } else if (typeof value === "number") {
        if (!(0 <= value && value <= 255))
          return reporter.error("non-byte EncoderBuffer value");
        this.value = value;
        this.length = 1;
      } else if (typeof value === "string") {
        this.value = value;
        this.length = Buffer2.byteLength(value);
      } else if (Buffer2.isBuffer(value)) {
        this.value = value;
        this.length = value.length;
      } else {
        return reporter.error("Unsupported type: " + typeof value);
      }
    }
    exports.EncoderBuffer = EncoderBuffer;
    EncoderBuffer.isEncoderBuffer = function isEncoderBuffer(data) {
      if (data instanceof EncoderBuffer) {
        return true;
      }
      const isCompatible = typeof data === "object" && data.constructor.name === "EncoderBuffer" && typeof data.length === "number" && typeof data.join === "function";
      return isCompatible;
    };
    EncoderBuffer.prototype.join = function join2(out, offset) {
      if (!out)
        out = Buffer2.alloc(this.length);
      if (!offset)
        offset = 0;
      if (this.length === 0)
        return out;
      if (Array.isArray(this.value)) {
        this.value.forEach(function(item) {
          item.join(out, offset);
          offset += item.length;
        });
      } else {
        if (typeof this.value === "number")
          out[offset] = this.value;
        else if (typeof this.value === "string")
          out.write(this.value, offset);
        else if (Buffer2.isBuffer(this.value))
          this.value.copy(out, offset);
        offset += this.length;
      }
      return out;
    };
  }
});

// ../../node_modules/minimalistic-assert/index.js
var require_minimalistic_assert = __commonJS({
  "../../node_modules/minimalistic-assert/index.js"(exports, module) {
    module.exports = assert;
    function assert(val, msg) {
      if (!val)
        throw new Error(msg || "Assertion failed");
    }
    assert.equal = function assertEqual(l, r, msg) {
      if (l != r)
        throw new Error(msg || "Assertion failed: " + l + " != " + r);
    };
  }
});

// ../../node_modules/asn1.js/lib/asn1/base/node.js
var require_node = __commonJS({
  "../../node_modules/asn1.js/lib/asn1/base/node.js"(exports, module) {
    "use strict";
    var Reporter = require_reporter().Reporter;
    var EncoderBuffer = require_buffer().EncoderBuffer;
    var DecoderBuffer = require_buffer().DecoderBuffer;
    var assert = require_minimalistic_assert();
    var tags = [
      "seq",
      "seqof",
      "set",
      "setof",
      "objid",
      "bool",
      "gentime",
      "utctime",
      "null_",
      "enum",
      "int",
      "objDesc",
      "bitstr",
      "bmpstr",
      "charstr",
      "genstr",
      "graphstr",
      "ia5str",
      "iso646str",
      "numstr",
      "octstr",
      "printstr",
      "t61str",
      "unistr",
      "utf8str",
      "videostr"
    ];
    var methods = [
      "key",
      "obj",
      "use",
      "optional",
      "explicit",
      "implicit",
      "def",
      "choice",
      "any",
      "contains"
    ].concat(tags);
    var overrided = [
      "_peekTag",
      "_decodeTag",
      "_use",
      "_decodeStr",
      "_decodeObjid",
      "_decodeTime",
      "_decodeNull",
      "_decodeInt",
      "_decodeBool",
      "_decodeList",
      "_encodeComposite",
      "_encodeStr",
      "_encodeObjid",
      "_encodeTime",
      "_encodeNull",
      "_encodeInt",
      "_encodeBool"
    ];
    function Node(enc, parent, name) {
      const state = {};
      this._baseState = state;
      state.name = name;
      state.enc = enc;
      state.parent = parent || null;
      state.children = null;
      state.tag = null;
      state.args = null;
      state.reverseArgs = null;
      state.choice = null;
      state.optional = false;
      state.any = false;
      state.obj = false;
      state.use = null;
      state.useDecoder = null;
      state.key = null;
      state["default"] = null;
      state.explicit = null;
      state.implicit = null;
      state.contains = null;
      if (!state.parent) {
        state.children = [];
        this._wrap();
      }
    }
    module.exports = Node;
    var stateProps = [
      "enc",
      "parent",
      "children",
      "tag",
      "args",
      "reverseArgs",
      "choice",
      "optional",
      "any",
      "obj",
      "use",
      "alteredUse",
      "key",
      "default",
      "explicit",
      "implicit",
      "contains"
    ];
    Node.prototype.clone = function clone() {
      const state = this._baseState;
      const cstate = {};
      stateProps.forEach(function(prop) {
        cstate[prop] = state[prop];
      });
      const res = new this.constructor(cstate.parent);
      res._baseState = cstate;
      return res;
    };
    Node.prototype._wrap = function wrap() {
      const state = this._baseState;
      methods.forEach(function(method) {
        this[method] = function _wrappedMethod() {
          const clone = new this.constructor(this);
          state.children.push(clone);
          return clone[method].apply(clone, arguments);
        };
      }, this);
    };
    Node.prototype._init = function init(body) {
      const state = this._baseState;
      assert(state.parent === null);
      body.call(this);
      state.children = state.children.filter(function(child) {
        return child._baseState.parent === this;
      }, this);
      assert.equal(state.children.length, 1, "Root node can have only one child");
    };
    Node.prototype._useArgs = function useArgs(args) {
      const state = this._baseState;
      const children = args.filter(function(arg) {
        return arg instanceof this.constructor;
      }, this);
      args = args.filter(function(arg) {
        return !(arg instanceof this.constructor);
      }, this);
      if (children.length !== 0) {
        assert(state.children === null);
        state.children = children;
        children.forEach(function(child) {
          child._baseState.parent = this;
        }, this);
      }
      if (args.length !== 0) {
        assert(state.args === null);
        state.args = args;
        state.reverseArgs = args.map(function(arg) {
          if (typeof arg !== "object" || arg.constructor !== Object)
            return arg;
          const res = {};
          Object.keys(arg).forEach(function(key) {
            if (key == (key | 0))
              key |= 0;
            const value = arg[key];
            res[value] = key;
          });
          return res;
        });
      }
    };
    overrided.forEach(function(method) {
      Node.prototype[method] = function _overrided() {
        const state = this._baseState;
        throw new Error(method + " not implemented for encoding: " + state.enc);
      };
    });
    tags.forEach(function(tag) {
      Node.prototype[tag] = function _tagMethod() {
        const state = this._baseState;
        const args = Array.prototype.slice.call(arguments);
        assert(state.tag === null);
        state.tag = tag;
        this._useArgs(args);
        return this;
      };
    });
    Node.prototype.use = function use(item) {
      assert(item);
      const state = this._baseState;
      assert(state.use === null);
      state.use = item;
      return this;
    };
    Node.prototype.optional = function optional() {
      const state = this._baseState;
      state.optional = true;
      return this;
    };
    Node.prototype.def = function def(val) {
      const state = this._baseState;
      assert(state["default"] === null);
      state["default"] = val;
      state.optional = true;
      return this;
    };
    Node.prototype.explicit = function explicit(num) {
      const state = this._baseState;
      assert(state.explicit === null && state.implicit === null);
      state.explicit = num;
      return this;
    };
    Node.prototype.implicit = function implicit(num) {
      const state = this._baseState;
      assert(state.explicit === null && state.implicit === null);
      state.implicit = num;
      return this;
    };
    Node.prototype.obj = function obj() {
      const state = this._baseState;
      const args = Array.prototype.slice.call(arguments);
      state.obj = true;
      if (args.length !== 0)
        this._useArgs(args);
      return this;
    };
    Node.prototype.key = function key(newKey) {
      const state = this._baseState;
      assert(state.key === null);
      state.key = newKey;
      return this;
    };
    Node.prototype.any = function any() {
      const state = this._baseState;
      state.any = true;
      return this;
    };
    Node.prototype.choice = function choice(obj) {
      const state = this._baseState;
      assert(state.choice === null);
      state.choice = obj;
      this._useArgs(Object.keys(obj).map(function(key) {
        return obj[key];
      }));
      return this;
    };
    Node.prototype.contains = function contains(item) {
      const state = this._baseState;
      assert(state.use === null);
      state.contains = item;
      return this;
    };
    Node.prototype._decode = function decode(input, options) {
      const state = this._baseState;
      if (state.parent === null)
        return input.wrapResult(state.children[0]._decode(input, options));
      let result = state["default"];
      let present = true;
      let prevKey = null;
      if (state.key !== null)
        prevKey = input.enterKey(state.key);
      if (state.optional) {
        let tag = null;
        if (state.explicit !== null)
          tag = state.explicit;
        else if (state.implicit !== null)
          tag = state.implicit;
        else if (state.tag !== null)
          tag = state.tag;
        if (tag === null && !state.any) {
          const save = input.save();
          try {
            if (state.choice === null)
              this._decodeGeneric(state.tag, input, options);
            else
              this._decodeChoice(input, options);
            present = true;
          } catch (e) {
            present = false;
          }
          input.restore(save);
        } else {
          present = this._peekTag(input, tag, state.any);
          if (input.isError(present))
            return present;
        }
      }
      let prevObj;
      if (state.obj && present)
        prevObj = input.enterObject();
      if (present) {
        if (state.explicit !== null) {
          const explicit = this._decodeTag(input, state.explicit);
          if (input.isError(explicit))
            return explicit;
          input = explicit;
        }
        const start = input.offset;
        if (state.use === null && state.choice === null) {
          let save;
          if (state.any)
            save = input.save();
          const body = this._decodeTag(
            input,
            state.implicit !== null ? state.implicit : state.tag,
            state.any
          );
          if (input.isError(body))
            return body;
          if (state.any)
            result = input.raw(save);
          else
            input = body;
        }
        if (options && options.track && state.tag !== null)
          options.track(input.path(), start, input.length, "tagged");
        if (options && options.track && state.tag !== null)
          options.track(input.path(), input.offset, input.length, "content");
        if (state.any) {
        } else if (state.choice === null) {
          result = this._decodeGeneric(state.tag, input, options);
        } else {
          result = this._decodeChoice(input, options);
        }
        if (input.isError(result))
          return result;
        if (!state.any && state.choice === null && state.children !== null) {
          state.children.forEach(function decodeChildren(child) {
            child._decode(input, options);
          });
        }
        if (state.contains && (state.tag === "octstr" || state.tag === "bitstr")) {
          const data = new DecoderBuffer(result);
          result = this._getUse(state.contains, input._reporterState.obj)._decode(data, options);
        }
      }
      if (state.obj && present)
        result = input.leaveObject(prevObj);
      if (state.key !== null && (result !== null || present === true))
        input.leaveKey(prevKey, state.key, result);
      else if (prevKey !== null)
        input.exitKey(prevKey);
      return result;
    };
    Node.prototype._decodeGeneric = function decodeGeneric(tag, input, options) {
      const state = this._baseState;
      if (tag === "seq" || tag === "set")
        return null;
      if (tag === "seqof" || tag === "setof")
        return this._decodeList(input, tag, state.args[0], options);
      else if (/str$/.test(tag))
        return this._decodeStr(input, tag, options);
      else if (tag === "objid" && state.args)
        return this._decodeObjid(input, state.args[0], state.args[1], options);
      else if (tag === "objid")
        return this._decodeObjid(input, null, null, options);
      else if (tag === "gentime" || tag === "utctime")
        return this._decodeTime(input, tag, options);
      else if (tag === "null_")
        return this._decodeNull(input, options);
      else if (tag === "bool")
        return this._decodeBool(input, options);
      else if (tag === "objDesc")
        return this._decodeStr(input, tag, options);
      else if (tag === "int" || tag === "enum")
        return this._decodeInt(input, state.args && state.args[0], options);
      if (state.use !== null) {
        return this._getUse(state.use, input._reporterState.obj)._decode(input, options);
      } else {
        return input.error("unknown tag: " + tag);
      }
    };
    Node.prototype._getUse = function _getUse(entity, obj) {
      const state = this._baseState;
      state.useDecoder = this._use(entity, obj);
      assert(state.useDecoder._baseState.parent === null);
      state.useDecoder = state.useDecoder._baseState.children[0];
      if (state.implicit !== state.useDecoder._baseState.implicit) {
        state.useDecoder = state.useDecoder.clone();
        state.useDecoder._baseState.implicit = state.implicit;
      }
      return state.useDecoder;
    };
    Node.prototype._decodeChoice = function decodeChoice(input, options) {
      const state = this._baseState;
      let result = null;
      let match = false;
      Object.keys(state.choice).some(function(key) {
        const save = input.save();
        const node = state.choice[key];
        try {
          const value = node._decode(input, options);
          if (input.isError(value))
            return false;
          result = { type: key, value };
          match = true;
        } catch (e) {
          input.restore(save);
          return false;
        }
        return true;
      }, this);
      if (!match)
        return input.error("Choice not matched");
      return result;
    };
    Node.prototype._createEncoderBuffer = function createEncoderBuffer(data) {
      return new EncoderBuffer(data, this.reporter);
    };
    Node.prototype._encode = function encode(data, reporter, parent) {
      const state = this._baseState;
      if (state["default"] !== null && state["default"] === data)
        return;
      const result = this._encodeValue(data, reporter, parent);
      if (result === void 0)
        return;
      if (this._skipDefault(result, reporter, parent))
        return;
      return result;
    };
    Node.prototype._encodeValue = function encode(data, reporter, parent) {
      const state = this._baseState;
      if (state.parent === null)
        return state.children[0]._encode(data, reporter || new Reporter());
      let result = null;
      this.reporter = reporter;
      if (state.optional && data === void 0) {
        if (state["default"] !== null)
          data = state["default"];
        else
          return;
      }
      let content = null;
      let primitive = false;
      if (state.any) {
        result = this._createEncoderBuffer(data);
      } else if (state.choice) {
        result = this._encodeChoice(data, reporter);
      } else if (state.contains) {
        content = this._getUse(state.contains, parent)._encode(data, reporter);
        primitive = true;
      } else if (state.children) {
        content = state.children.map(function(child) {
          if (child._baseState.tag === "null_")
            return child._encode(null, reporter, data);
          if (child._baseState.key === null)
            return reporter.error("Child should have a key");
          const prevKey = reporter.enterKey(child._baseState.key);
          if (typeof data !== "object")
            return reporter.error("Child expected, but input is not object");
          const res = child._encode(data[child._baseState.key], reporter, data);
          reporter.leaveKey(prevKey);
          return res;
        }, this).filter(function(child) {
          return child;
        });
        content = this._createEncoderBuffer(content);
      } else {
        if (state.tag === "seqof" || state.tag === "setof") {
          if (!(state.args && state.args.length === 1))
            return reporter.error("Too many args for : " + state.tag);
          if (!Array.isArray(data))
            return reporter.error("seqof/setof, but data is not Array");
          const child = this.clone();
          child._baseState.implicit = null;
          content = this._createEncoderBuffer(data.map(function(item) {
            const state2 = this._baseState;
            return this._getUse(state2.args[0], data)._encode(item, reporter);
          }, child));
        } else if (state.use !== null) {
          result = this._getUse(state.use, parent)._encode(data, reporter);
        } else {
          content = this._encodePrimitive(state.tag, data);
          primitive = true;
        }
      }
      if (!state.any && state.choice === null) {
        const tag = state.implicit !== null ? state.implicit : state.tag;
        const cls = state.implicit === null ? "universal" : "context";
        if (tag === null) {
          if (state.use === null)
            reporter.error("Tag could be omitted only for .use()");
        } else {
          if (state.use === null)
            result = this._encodeComposite(tag, primitive, cls, content);
        }
      }
      if (state.explicit !== null)
        result = this._encodeComposite(state.explicit, false, "context", result);
      return result;
    };
    Node.prototype._encodeChoice = function encodeChoice(data, reporter) {
      const state = this._baseState;
      const node = state.choice[data.type];
      if (!node) {
        assert(
          false,
          data.type + " not found in " + JSON.stringify(Object.keys(state.choice))
        );
      }
      return node._encode(data.value, reporter);
    };
    Node.prototype._encodePrimitive = function encodePrimitive(tag, data) {
      const state = this._baseState;
      if (/str$/.test(tag))
        return this._encodeStr(data, tag);
      else if (tag === "objid" && state.args)
        return this._encodeObjid(data, state.reverseArgs[0], state.args[1]);
      else if (tag === "objid")
        return this._encodeObjid(data, null, null);
      else if (tag === "gentime" || tag === "utctime")
        return this._encodeTime(data, tag);
      else if (tag === "null_")
        return this._encodeNull();
      else if (tag === "int" || tag === "enum")
        return this._encodeInt(data, state.args && state.reverseArgs[0]);
      else if (tag === "bool")
        return this._encodeBool(data);
      else if (tag === "objDesc")
        return this._encodeStr(data, tag);
      else
        throw new Error("Unsupported tag: " + tag);
    };
    Node.prototype._isNumstr = function isNumstr(str) {
      return /^[0-9 ]*$/.test(str);
    };
    Node.prototype._isPrintstr = function isPrintstr(str) {
      return /^[A-Za-z0-9 '()+,-./:=?]*$/.test(str);
    };
  }
});

// ../../node_modules/asn1.js/lib/asn1/constants/der.js
var require_der = __commonJS({
  "../../node_modules/asn1.js/lib/asn1/constants/der.js"(exports) {
    "use strict";
    function reverse(map) {
      const res = {};
      Object.keys(map).forEach(function(key) {
        if ((key | 0) == key)
          key = key | 0;
        const value = map[key];
        res[value] = key;
      });
      return res;
    }
    exports.tagClass = {
      0: "universal",
      1: "application",
      2: "context",
      3: "private"
    };
    exports.tagClassByName = reverse(exports.tagClass);
    exports.tag = {
      0: "end",
      1: "bool",
      2: "int",
      3: "bitstr",
      4: "octstr",
      5: "null_",
      6: "objid",
      7: "objDesc",
      8: "external",
      9: "real",
      10: "enum",
      11: "embed",
      12: "utf8str",
      13: "relativeOid",
      16: "seq",
      17: "set",
      18: "numstr",
      19: "printstr",
      20: "t61str",
      21: "videostr",
      22: "ia5str",
      23: "utctime",
      24: "gentime",
      25: "graphstr",
      26: "iso646str",
      27: "genstr",
      28: "unistr",
      29: "charstr",
      30: "bmpstr"
    };
    exports.tagByName = reverse(exports.tag);
  }
});

// ../../node_modules/asn1.js/lib/asn1/encoders/der.js
var require_der2 = __commonJS({
  "../../node_modules/asn1.js/lib/asn1/encoders/der.js"(exports, module) {
    "use strict";
    var inherits = require_inherits();
    var Buffer2 = require_safer().Buffer;
    var Node = require_node();
    var der2 = require_der();
    function DEREncoder(entity) {
      this.enc = "der";
      this.name = entity.name;
      this.entity = entity;
      this.tree = new DERNode();
      this.tree._init(entity.body);
    }
    module.exports = DEREncoder;
    DEREncoder.prototype.encode = function encode(data, reporter) {
      return this.tree._encode(data, reporter).join();
    };
    function DERNode(parent) {
      Node.call(this, "der", parent);
    }
    inherits(DERNode, Node);
    DERNode.prototype._encodeComposite = function encodeComposite(tag, primitive, cls, content) {
      const encodedTag = encodeTag(tag, primitive, cls, this.reporter);
      if (content.length < 128) {
        const header3 = Buffer2.alloc(2);
        header3[0] = encodedTag;
        header3[1] = content.length;
        return this._createEncoderBuffer([header3, content]);
      }
      let lenOctets = 1;
      for (let i = content.length; i >= 256; i >>= 8)
        lenOctets++;
      const header2 = Buffer2.alloc(1 + 1 + lenOctets);
      header2[0] = encodedTag;
      header2[1] = 128 | lenOctets;
      for (let i = 1 + lenOctets, j = content.length; j > 0; i--, j >>= 8)
        header2[i] = j & 255;
      return this._createEncoderBuffer([header2, content]);
    };
    DERNode.prototype._encodeStr = function encodeStr(str, tag) {
      if (tag === "bitstr") {
        return this._createEncoderBuffer([str.unused | 0, str.data]);
      } else if (tag === "bmpstr") {
        const buf = Buffer2.alloc(str.length * 2);
        for (let i = 0; i < str.length; i++) {
          buf.writeUInt16BE(str.charCodeAt(i), i * 2);
        }
        return this._createEncoderBuffer(buf);
      } else if (tag === "numstr") {
        if (!this._isNumstr(str)) {
          return this.reporter.error("Encoding of string type: numstr supports only digits and space");
        }
        return this._createEncoderBuffer(str);
      } else if (tag === "printstr") {
        if (!this._isPrintstr(str)) {
          return this.reporter.error("Encoding of string type: printstr supports only latin upper and lower case letters, digits, space, apostrophe, left and rigth parenthesis, plus sign, comma, hyphen, dot, slash, colon, equal sign, question mark");
        }
        return this._createEncoderBuffer(str);
      } else if (/str$/.test(tag)) {
        return this._createEncoderBuffer(str);
      } else if (tag === "objDesc") {
        return this._createEncoderBuffer(str);
      } else {
        return this.reporter.error("Encoding of string type: " + tag + " unsupported");
      }
    };
    DERNode.prototype._encodeObjid = function encodeObjid(id, values, relative) {
      if (typeof id === "string") {
        if (!values)
          return this.reporter.error("string objid given, but no values map found");
        if (!values.hasOwnProperty(id))
          return this.reporter.error("objid not found in values map");
        id = values[id].split(/[\s.]+/g);
        for (let i = 0; i < id.length; i++)
          id[i] |= 0;
      } else if (Array.isArray(id)) {
        id = id.slice();
        for (let i = 0; i < id.length; i++)
          id[i] |= 0;
      }
      if (!Array.isArray(id)) {
        return this.reporter.error("objid() should be either array or string, got: " + JSON.stringify(id));
      }
      if (!relative) {
        if (id[1] >= 40)
          return this.reporter.error("Second objid identifier OOB");
        id.splice(0, 2, id[0] * 40 + id[1]);
      }
      let size = 0;
      for (let i = 0; i < id.length; i++) {
        let ident = id[i];
        for (size++; ident >= 128; ident >>= 7)
          size++;
      }
      const objid = Buffer2.alloc(size);
      let offset = objid.length - 1;
      for (let i = id.length - 1; i >= 0; i--) {
        let ident = id[i];
        objid[offset--] = ident & 127;
        while ((ident >>= 7) > 0)
          objid[offset--] = 128 | ident & 127;
      }
      return this._createEncoderBuffer(objid);
    };
    function two(num) {
      if (num < 10)
        return "0" + num;
      else
        return num;
    }
    DERNode.prototype._encodeTime = function encodeTime(time, tag) {
      let str;
      const date = new Date(time);
      if (tag === "gentime") {
        str = [
          two(date.getUTCFullYear()),
          two(date.getUTCMonth() + 1),
          two(date.getUTCDate()),
          two(date.getUTCHours()),
          two(date.getUTCMinutes()),
          two(date.getUTCSeconds()),
          "Z"
        ].join("");
      } else if (tag === "utctime") {
        str = [
          two(date.getUTCFullYear() % 100),
          two(date.getUTCMonth() + 1),
          two(date.getUTCDate()),
          two(date.getUTCHours()),
          two(date.getUTCMinutes()),
          two(date.getUTCSeconds()),
          "Z"
        ].join("");
      } else {
        this.reporter.error("Encoding " + tag + " time is not supported yet");
      }
      return this._encodeStr(str, "octstr");
    };
    DERNode.prototype._encodeNull = function encodeNull() {
      return this._createEncoderBuffer("");
    };
    DERNode.prototype._encodeInt = function encodeInt(num, values) {
      if (typeof num === "string") {
        if (!values)
          return this.reporter.error("String int or enum given, but no values map");
        if (!values.hasOwnProperty(num)) {
          return this.reporter.error("Values map doesn't contain: " + JSON.stringify(num));
        }
        num = values[num];
      }
      if (typeof num !== "number" && !Buffer2.isBuffer(num)) {
        const numArray = num.toArray();
        if (!num.sign && numArray[0] & 128) {
          numArray.unshift(0);
        }
        num = Buffer2.from(numArray);
      }
      if (Buffer2.isBuffer(num)) {
        let size2 = num.length;
        if (num.length === 0)
          size2++;
        const out2 = Buffer2.alloc(size2);
        num.copy(out2);
        if (num.length === 0)
          out2[0] = 0;
        return this._createEncoderBuffer(out2);
      }
      if (num < 128)
        return this._createEncoderBuffer(num);
      if (num < 256)
        return this._createEncoderBuffer([0, num]);
      let size = 1;
      for (let i = num; i >= 256; i >>= 8)
        size++;
      const out = new Array(size);
      for (let i = out.length - 1; i >= 0; i--) {
        out[i] = num & 255;
        num >>= 8;
      }
      if (out[0] & 128) {
        out.unshift(0);
      }
      return this._createEncoderBuffer(Buffer2.from(out));
    };
    DERNode.prototype._encodeBool = function encodeBool(value) {
      return this._createEncoderBuffer(value ? 255 : 0);
    };
    DERNode.prototype._use = function use(entity, obj) {
      if (typeof entity === "function")
        entity = entity(obj);
      return entity._getEncoder("der").tree;
    };
    DERNode.prototype._skipDefault = function skipDefault(dataBuffer, reporter, parent) {
      const state = this._baseState;
      let i;
      if (state["default"] === null)
        return false;
      const data = dataBuffer.join();
      if (state.defaultBuffer === void 0)
        state.defaultBuffer = this._encodeValue(state["default"], reporter, parent).join();
      if (data.length !== state.defaultBuffer.length)
        return false;
      for (i = 0; i < data.length; i++)
        if (data[i] !== state.defaultBuffer[i])
          return false;
      return true;
    };
    function encodeTag(tag, primitive, cls, reporter) {
      let res;
      if (tag === "seqof")
        tag = "seq";
      else if (tag === "setof")
        tag = "set";
      if (der2.tagByName.hasOwnProperty(tag))
        res = der2.tagByName[tag];
      else if (typeof tag === "number" && (tag | 0) === tag)
        res = tag;
      else
        return reporter.error("Unknown tag: " + tag);
      if (res >= 31)
        return reporter.error("Multi-octet tag encoding unsupported");
      if (!primitive)
        res |= 32;
      res |= der2.tagClassByName[cls || "universal"] << 6;
      return res;
    }
  }
});

// ../../node_modules/asn1.js/lib/asn1/encoders/pem.js
var require_pem = __commonJS({
  "../../node_modules/asn1.js/lib/asn1/encoders/pem.js"(exports, module) {
    "use strict";
    var inherits = require_inherits();
    var DEREncoder = require_der2();
    function PEMEncoder(entity) {
      DEREncoder.call(this, entity);
      this.enc = "pem";
    }
    inherits(PEMEncoder, DEREncoder);
    module.exports = PEMEncoder;
    PEMEncoder.prototype.encode = function encode(data, options) {
      const buf = DEREncoder.prototype.encode.call(this, data);
      const p = buf.toString("base64");
      const out = ["-----BEGIN " + options.label + "-----"];
      for (let i = 0; i < p.length; i += 64)
        out.push(p.slice(i, i + 64));
      out.push("-----END " + options.label + "-----");
      return out.join("\n");
    };
  }
});

// ../../node_modules/asn1.js/lib/asn1/encoders/index.js
var require_encoders = __commonJS({
  "../../node_modules/asn1.js/lib/asn1/encoders/index.js"(exports) {
    "use strict";
    var encoders = exports;
    encoders.der = require_der2();
    encoders.pem = require_pem();
  }
});

// ../../node_modules/asn1.js/lib/asn1/decoders/der.js
var require_der3 = __commonJS({
  "../../node_modules/asn1.js/lib/asn1/decoders/der.js"(exports, module) {
    "use strict";
    var inherits = require_inherits();
    var bignum = require_bn();
    var DecoderBuffer = require_buffer().DecoderBuffer;
    var Node = require_node();
    var der2 = require_der();
    function DERDecoder(entity) {
      this.enc = "der";
      this.name = entity.name;
      this.entity = entity;
      this.tree = new DERNode();
      this.tree._init(entity.body);
    }
    module.exports = DERDecoder;
    DERDecoder.prototype.decode = function decode(data, options) {
      if (!DecoderBuffer.isDecoderBuffer(data)) {
        data = new DecoderBuffer(data, options);
      }
      return this.tree._decode(data, options);
    };
    function DERNode(parent) {
      Node.call(this, "der", parent);
    }
    inherits(DERNode, Node);
    DERNode.prototype._peekTag = function peekTag(buffer, tag, any) {
      if (buffer.isEmpty())
        return false;
      const state = buffer.save();
      const decodedTag = derDecodeTag(buffer, 'Failed to peek tag: "' + tag + '"');
      if (buffer.isError(decodedTag))
        return decodedTag;
      buffer.restore(state);
      return decodedTag.tag === tag || decodedTag.tagStr === tag || decodedTag.tagStr + "of" === tag || any;
    };
    DERNode.prototype._decodeTag = function decodeTag(buffer, tag, any) {
      const decodedTag = derDecodeTag(
        buffer,
        'Failed to decode tag of "' + tag + '"'
      );
      if (buffer.isError(decodedTag))
        return decodedTag;
      let len = derDecodeLen(
        buffer,
        decodedTag.primitive,
        'Failed to get length of "' + tag + '"'
      );
      if (buffer.isError(len))
        return len;
      if (!any && decodedTag.tag !== tag && decodedTag.tagStr !== tag && decodedTag.tagStr + "of" !== tag) {
        return buffer.error('Failed to match tag: "' + tag + '"');
      }
      if (decodedTag.primitive || len !== null)
        return buffer.skip(len, 'Failed to match body of: "' + tag + '"');
      const state = buffer.save();
      const res = this._skipUntilEnd(
        buffer,
        'Failed to skip indefinite length body: "' + this.tag + '"'
      );
      if (buffer.isError(res))
        return res;
      len = buffer.offset - state.offset;
      buffer.restore(state);
      return buffer.skip(len, 'Failed to match body of: "' + tag + '"');
    };
    DERNode.prototype._skipUntilEnd = function skipUntilEnd(buffer, fail) {
      for (; ; ) {
        const tag = derDecodeTag(buffer, fail);
        if (buffer.isError(tag))
          return tag;
        const len = derDecodeLen(buffer, tag.primitive, fail);
        if (buffer.isError(len))
          return len;
        let res;
        if (tag.primitive || len !== null)
          res = buffer.skip(len);
        else
          res = this._skipUntilEnd(buffer, fail);
        if (buffer.isError(res))
          return res;
        if (tag.tagStr === "end")
          break;
      }
    };
    DERNode.prototype._decodeList = function decodeList(buffer, tag, decoder, options) {
      const result = [];
      while (!buffer.isEmpty()) {
        const possibleEnd = this._peekTag(buffer, "end");
        if (buffer.isError(possibleEnd))
          return possibleEnd;
        const res = decoder.decode(buffer, "der", options);
        if (buffer.isError(res) && possibleEnd)
          break;
        result.push(res);
      }
      return result;
    };
    DERNode.prototype._decodeStr = function decodeStr(buffer, tag) {
      if (tag === "bitstr") {
        const unused = buffer.readUInt8();
        if (buffer.isError(unused))
          return unused;
        return { unused, data: buffer.raw() };
      } else if (tag === "bmpstr") {
        const raw = buffer.raw();
        if (raw.length % 2 === 1)
          return buffer.error("Decoding of string type: bmpstr length mismatch");
        let str = "";
        for (let i = 0; i < raw.length / 2; i++) {
          str += String.fromCharCode(raw.readUInt16BE(i * 2));
        }
        return str;
      } else if (tag === "numstr") {
        const numstr = buffer.raw().toString("ascii");
        if (!this._isNumstr(numstr)) {
          return buffer.error("Decoding of string type: numstr unsupported characters");
        }
        return numstr;
      } else if (tag === "octstr") {
        return buffer.raw();
      } else if (tag === "objDesc") {
        return buffer.raw();
      } else if (tag === "printstr") {
        const printstr = buffer.raw().toString("ascii");
        if (!this._isPrintstr(printstr)) {
          return buffer.error("Decoding of string type: printstr unsupported characters");
        }
        return printstr;
      } else if (/str$/.test(tag)) {
        return buffer.raw().toString();
      } else {
        return buffer.error("Decoding of string type: " + tag + " unsupported");
      }
    };
    DERNode.prototype._decodeObjid = function decodeObjid(buffer, values, relative) {
      let result;
      const identifiers = [];
      let ident = 0;
      let subident = 0;
      while (!buffer.isEmpty()) {
        subident = buffer.readUInt8();
        ident <<= 7;
        ident |= subident & 127;
        if ((subident & 128) === 0) {
          identifiers.push(ident);
          ident = 0;
        }
      }
      if (subident & 128)
        identifiers.push(ident);
      const first = identifiers[0] / 40 | 0;
      const second = identifiers[0] % 40;
      if (relative)
        result = identifiers;
      else
        result = [first, second].concat(identifiers.slice(1));
      if (values) {
        let tmp = values[result.join(" ")];
        if (tmp === void 0)
          tmp = values[result.join(".")];
        if (tmp !== void 0)
          result = tmp;
      }
      return result;
    };
    DERNode.prototype._decodeTime = function decodeTime(buffer, tag) {
      const str = buffer.raw().toString();
      let year;
      let mon;
      let day;
      let hour;
      let min;
      let sec;
      if (tag === "gentime") {
        year = str.slice(0, 4) | 0;
        mon = str.slice(4, 6) | 0;
        day = str.slice(6, 8) | 0;
        hour = str.slice(8, 10) | 0;
        min = str.slice(10, 12) | 0;
        sec = str.slice(12, 14) | 0;
      } else if (tag === "utctime") {
        year = str.slice(0, 2) | 0;
        mon = str.slice(2, 4) | 0;
        day = str.slice(4, 6) | 0;
        hour = str.slice(6, 8) | 0;
        min = str.slice(8, 10) | 0;
        sec = str.slice(10, 12) | 0;
        if (year < 70)
          year = 2e3 + year;
        else
          year = 1900 + year;
      } else {
        return buffer.error("Decoding " + tag + " time is not supported yet");
      }
      return Date.UTC(year, mon - 1, day, hour, min, sec, 0);
    };
    DERNode.prototype._decodeNull = function decodeNull() {
      return null;
    };
    DERNode.prototype._decodeBool = function decodeBool(buffer) {
      const res = buffer.readUInt8();
      if (buffer.isError(res))
        return res;
      else
        return res !== 0;
    };
    DERNode.prototype._decodeInt = function decodeInt(buffer, values) {
      const raw = buffer.raw();
      let res = new bignum(raw);
      if (values)
        res = values[res.toString(10)] || res;
      return res;
    };
    DERNode.prototype._use = function use(entity, obj) {
      if (typeof entity === "function")
        entity = entity(obj);
      return entity._getDecoder("der").tree;
    };
    function derDecodeTag(buf, fail) {
      let tag = buf.readUInt8(fail);
      if (buf.isError(tag))
        return tag;
      const cls = der2.tagClass[tag >> 6];
      const primitive = (tag & 32) === 0;
      if ((tag & 31) === 31) {
        let oct = tag;
        tag = 0;
        while ((oct & 128) === 128) {
          oct = buf.readUInt8(fail);
          if (buf.isError(oct))
            return oct;
          tag <<= 7;
          tag |= oct & 127;
        }
      } else {
        tag &= 31;
      }
      const tagStr = der2.tag[tag];
      return {
        cls,
        primitive,
        tag,
        tagStr
      };
    }
    function derDecodeLen(buf, primitive, fail) {
      let len = buf.readUInt8(fail);
      if (buf.isError(len))
        return len;
      if (!primitive && len === 128)
        return null;
      if ((len & 128) === 0) {
        return len;
      }
      const num = len & 127;
      if (num > 4)
        return buf.error("length octect is too long");
      len = 0;
      for (let i = 0; i < num; i++) {
        len <<= 8;
        const j = buf.readUInt8(fail);
        if (buf.isError(j))
          return j;
        len |= j;
      }
      return len;
    }
  }
});

// ../../node_modules/asn1.js/lib/asn1/decoders/pem.js
var require_pem2 = __commonJS({
  "../../node_modules/asn1.js/lib/asn1/decoders/pem.js"(exports, module) {
    "use strict";
    var inherits = require_inherits();
    var Buffer2 = require_safer().Buffer;
    var DERDecoder = require_der3();
    function PEMDecoder(entity) {
      DERDecoder.call(this, entity);
      this.enc = "pem";
    }
    inherits(PEMDecoder, DERDecoder);
    module.exports = PEMDecoder;
    PEMDecoder.prototype.decode = function decode(data, options) {
      const lines = data.toString().split(/[\r\n]+/g);
      const label2 = options.label.toUpperCase();
      const re = /^-----(BEGIN|END) ([^-]+)-----$/;
      let start = -1;
      let end = -1;
      for (let i = 0; i < lines.length; i++) {
        const match = lines[i].match(re);
        if (match === null)
          continue;
        if (match[2] !== label2)
          continue;
        if (start === -1) {
          if (match[1] !== "BEGIN")
            break;
          start = i;
        } else {
          if (match[1] !== "END")
            break;
          end = i;
          break;
        }
      }
      if (start === -1 || end === -1)
        throw new Error("PEM section not found for: " + label2);
      const base64 = lines.slice(start + 1, end).join("");
      base64.replace(/[^a-z0-9+/=]+/gi, "");
      const input = Buffer2.from(base64, "base64");
      return DERDecoder.prototype.decode.call(this, input, options);
    };
  }
});

// ../../node_modules/asn1.js/lib/asn1/decoders/index.js
var require_decoders = __commonJS({
  "../../node_modules/asn1.js/lib/asn1/decoders/index.js"(exports) {
    "use strict";
    var decoders = exports;
    decoders.der = require_der3();
    decoders.pem = require_pem2();
  }
});

// ../../node_modules/asn1.js/lib/asn1/api.js
var require_api = __commonJS({
  "../../node_modules/asn1.js/lib/asn1/api.js"(exports) {
    "use strict";
    var encoders = require_encoders();
    var decoders = require_decoders();
    var inherits = require_inherits();
    var api = exports;
    api.define = function define(name, body) {
      return new Entity(name, body);
    };
    function Entity(name, body) {
      this.name = name;
      this.body = body;
      this.decoders = {};
      this.encoders = {};
    }
    Entity.prototype._createNamed = function createNamed(Base) {
      const name = this.name;
      function Generated(entity) {
        this._initNamed(entity, name);
      }
      inherits(Generated, Base);
      Generated.prototype._initNamed = function _initNamed(entity, name2) {
        Base.call(this, entity, name2);
      };
      return new Generated(this);
    };
    Entity.prototype._getDecoder = function _getDecoder(enc) {
      enc = enc || "der";
      if (!this.decoders.hasOwnProperty(enc))
        this.decoders[enc] = this._createNamed(decoders[enc]);
      return this.decoders[enc];
    };
    Entity.prototype.decode = function decode(data, enc, options) {
      return this._getDecoder(enc).decode(data, options);
    };
    Entity.prototype._getEncoder = function _getEncoder(enc) {
      enc = enc || "der";
      if (!this.encoders.hasOwnProperty(enc))
        this.encoders[enc] = this._createNamed(encoders[enc]);
      return this.encoders[enc];
    };
    Entity.prototype.encode = function encode(data, enc, reporter) {
      return this._getEncoder(enc).encode(data, reporter);
    };
  }
});

// ../../node_modules/asn1.js/lib/asn1/base/index.js
var require_base = __commonJS({
  "../../node_modules/asn1.js/lib/asn1/base/index.js"(exports) {
    "use strict";
    var base = exports;
    base.Reporter = require_reporter().Reporter;
    base.DecoderBuffer = require_buffer().DecoderBuffer;
    base.EncoderBuffer = require_buffer().EncoderBuffer;
    base.Node = require_node();
  }
});

// ../../node_modules/asn1.js/lib/asn1/constants/index.js
var require_constants = __commonJS({
  "../../node_modules/asn1.js/lib/asn1/constants/index.js"(exports) {
    "use strict";
    var constants = exports;
    constants._reverse = function reverse(map) {
      const res = {};
      Object.keys(map).forEach(function(key) {
        if ((key | 0) == key)
          key = key | 0;
        const value = map[key];
        res[value] = key;
      });
      return res;
    };
    constants.der = require_der();
  }
});

// ../../node_modules/asn1.js/lib/asn1.js
var require_asn1 = __commonJS({
  "../../node_modules/asn1.js/lib/asn1.js"(exports) {
    "use strict";
    var asn1 = exports;
    asn1.bignum = require_bn();
    asn1.define = require_api().define;
    asn1.base = require_base();
    asn1.constants = require_constants();
    asn1.decoders = require_decoders();
    asn1.encoders = require_encoders();
  }
});

// ../../node_modules/safe-buffer/index.js
var require_safe_buffer = __commonJS({
  "../../node_modules/safe-buffer/index.js"(exports, module) {
    var buffer = __require("buffer");
    var Buffer2 = buffer.Buffer;
    function copyProps(src, dst) {
      for (var key in src) {
        dst[key] = src[key];
      }
    }
    if (Buffer2.from && Buffer2.alloc && Buffer2.allocUnsafe && Buffer2.allocUnsafeSlow) {
      module.exports = buffer;
    } else {
      copyProps(buffer, exports);
      exports.Buffer = SafeBuffer;
    }
    function SafeBuffer(arg, encodingOrOffset, length) {
      return Buffer2(arg, encodingOrOffset, length);
    }
    SafeBuffer.prototype = Object.create(Buffer2.prototype);
    copyProps(Buffer2, SafeBuffer);
    SafeBuffer.from = function(arg, encodingOrOffset, length) {
      if (typeof arg === "number") {
        throw new TypeError("Argument must not be a number");
      }
      return Buffer2(arg, encodingOrOffset, length);
    };
    SafeBuffer.alloc = function(size, fill, encoding) {
      if (typeof size !== "number") {
        throw new TypeError("Argument must be a number");
      }
      var buf = Buffer2(size);
      if (fill !== void 0) {
        if (typeof encoding === "string") {
          buf.fill(fill, encoding);
        } else {
          buf.fill(fill);
        }
      } else {
        buf.fill(0);
      }
      return buf;
    };
    SafeBuffer.allocUnsafe = function(size) {
      if (typeof size !== "number") {
        throw new TypeError("Argument must be a number");
      }
      return Buffer2(size);
    };
    SafeBuffer.allocUnsafeSlow = function(size) {
      if (typeof size !== "number") {
        throw new TypeError("Argument must be a number");
      }
      return buffer.SlowBuffer(size);
    };
  }
});

// ../../node_modules/jws/lib/data-stream.js
var require_data_stream = __commonJS({
  "../../node_modules/jws/lib/data-stream.js"(exports, module) {
    var Buffer2 = require_safe_buffer().Buffer;
    var Stream3 = __require("stream");
    var util = __require("util");
    function DataStream(data) {
      this.buffer = null;
      this.writable = true;
      this.readable = true;
      if (!data) {
        this.buffer = Buffer2.alloc(0);
        return this;
      }
      if (typeof data.pipe === "function") {
        this.buffer = Buffer2.alloc(0);
        data.pipe(this);
        return this;
      }
      if (data.length || typeof data === "object") {
        this.buffer = data;
        this.writable = false;
        process.nextTick(function() {
          this.emit("end", data);
          this.readable = false;
          this.emit("close");
        }.bind(this));
        return this;
      }
      throw new TypeError("Unexpected data type (" + typeof data + ")");
    }
    util.inherits(DataStream, Stream3);
    DataStream.prototype.write = function write(data) {
      this.buffer = Buffer2.concat([this.buffer, Buffer2.from(data)]);
      this.emit("data", data);
    };
    DataStream.prototype.end = function end(data) {
      if (data)
        this.write(data);
      this.emit("end", data);
      this.emit("close");
      this.writable = false;
      this.readable = false;
    };
    module.exports = DataStream;
  }
});

// ../../node_modules/ecdsa-sig-formatter/src/param-bytes-for-alg.js
var require_param_bytes_for_alg = __commonJS({
  "../../node_modules/ecdsa-sig-formatter/src/param-bytes-for-alg.js"(exports, module) {
    "use strict";
    function getParamSize(keySize) {
      var result = (keySize / 8 | 0) + (keySize % 8 === 0 ? 0 : 1);
      return result;
    }
    var paramBytesForAlg = {
      ES256: getParamSize(256),
      ES384: getParamSize(384),
      ES512: getParamSize(521)
    };
    function getParamBytesForAlg(alg) {
      var paramBytes = paramBytesForAlg[alg];
      if (paramBytes) {
        return paramBytes;
      }
      throw new Error('Unknown algorithm "' + alg + '"');
    }
    module.exports = getParamBytesForAlg;
  }
});

// ../../node_modules/ecdsa-sig-formatter/src/ecdsa-sig-formatter.js
var require_ecdsa_sig_formatter = __commonJS({
  "../../node_modules/ecdsa-sig-formatter/src/ecdsa-sig-formatter.js"(exports, module) {
    "use strict";
    var Buffer2 = require_safe_buffer().Buffer;
    var getParamBytesForAlg = require_param_bytes_for_alg();
    var MAX_OCTET = 128;
    var CLASS_UNIVERSAL = 0;
    var PRIMITIVE_BIT = 32;
    var TAG_SEQ = 16;
    var TAG_INT = 2;
    var ENCODED_TAG_SEQ = TAG_SEQ | PRIMITIVE_BIT | CLASS_UNIVERSAL << 6;
    var ENCODED_TAG_INT = TAG_INT | CLASS_UNIVERSAL << 6;
    function base64Url(base64) {
      return base64.replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
    }
    function signatureAsBuffer(signature) {
      if (Buffer2.isBuffer(signature)) {
        return signature;
      } else if ("string" === typeof signature) {
        return Buffer2.from(signature, "base64");
      }
      throw new TypeError("ECDSA signature must be a Base64 string or a Buffer");
    }
    function derToJose(signature, alg) {
      signature = signatureAsBuffer(signature);
      var paramBytes = getParamBytesForAlg(alg);
      var maxEncodedParamLength = paramBytes + 1;
      var inputLength = signature.length;
      var offset = 0;
      if (signature[offset++] !== ENCODED_TAG_SEQ) {
        throw new Error('Could not find expected "seq"');
      }
      var seqLength = signature[offset++];
      if (seqLength === (MAX_OCTET | 1)) {
        seqLength = signature[offset++];
      }
      if (inputLength - offset < seqLength) {
        throw new Error('"seq" specified length of "' + seqLength + '", only "' + (inputLength - offset) + '" remaining');
      }
      if (signature[offset++] !== ENCODED_TAG_INT) {
        throw new Error('Could not find expected "int" for "r"');
      }
      var rLength = signature[offset++];
      if (inputLength - offset - 2 < rLength) {
        throw new Error('"r" specified length of "' + rLength + '", only "' + (inputLength - offset - 2) + '" available');
      }
      if (maxEncodedParamLength < rLength) {
        throw new Error('"r" specified length of "' + rLength + '", max of "' + maxEncodedParamLength + '" is acceptable');
      }
      var rOffset = offset;
      offset += rLength;
      if (signature[offset++] !== ENCODED_TAG_INT) {
        throw new Error('Could not find expected "int" for "s"');
      }
      var sLength = signature[offset++];
      if (inputLength - offset !== sLength) {
        throw new Error('"s" specified length of "' + sLength + '", expected "' + (inputLength - offset) + '"');
      }
      if (maxEncodedParamLength < sLength) {
        throw new Error('"s" specified length of "' + sLength + '", max of "' + maxEncodedParamLength + '" is acceptable');
      }
      var sOffset = offset;
      offset += sLength;
      if (offset !== inputLength) {
        throw new Error('Expected to consume entire buffer, but "' + (inputLength - offset) + '" bytes remain');
      }
      var rPadding = paramBytes - rLength, sPadding = paramBytes - sLength;
      var dst = Buffer2.allocUnsafe(rPadding + rLength + sPadding + sLength);
      for (offset = 0; offset < rPadding; ++offset) {
        dst[offset] = 0;
      }
      signature.copy(dst, offset, rOffset + Math.max(-rPadding, 0), rOffset + rLength);
      offset = paramBytes;
      for (var o = offset; offset < o + sPadding; ++offset) {
        dst[offset] = 0;
      }
      signature.copy(dst, offset, sOffset + Math.max(-sPadding, 0), sOffset + sLength);
      dst = dst.toString("base64");
      dst = base64Url(dst);
      return dst;
    }
    function countPadding(buf, start, stop) {
      var padding = 0;
      while (start + padding < stop && buf[start + padding] === 0) {
        ++padding;
      }
      var needsSign = buf[start + padding] >= MAX_OCTET;
      if (needsSign) {
        --padding;
      }
      return padding;
    }
    function joseToDer(signature, alg) {
      signature = signatureAsBuffer(signature);
      var paramBytes = getParamBytesForAlg(alg);
      var signatureBytes = signature.length;
      if (signatureBytes !== paramBytes * 2) {
        throw new TypeError('"' + alg + '" signatures must be "' + paramBytes * 2 + '" bytes, saw "' + signatureBytes + '"');
      }
      var rPadding = countPadding(signature, 0, paramBytes);
      var sPadding = countPadding(signature, paramBytes, signature.length);
      var rLength = paramBytes - rPadding;
      var sLength = paramBytes - sPadding;
      var rsBytes = 1 + 1 + rLength + 1 + 1 + sLength;
      var shortLength = rsBytes < MAX_OCTET;
      var dst = Buffer2.allocUnsafe((shortLength ? 2 : 3) + rsBytes);
      var offset = 0;
      dst[offset++] = ENCODED_TAG_SEQ;
      if (shortLength) {
        dst[offset++] = rsBytes;
      } else {
        dst[offset++] = MAX_OCTET | 1;
        dst[offset++] = rsBytes & 255;
      }
      dst[offset++] = ENCODED_TAG_INT;
      dst[offset++] = rLength;
      if (rPadding < 0) {
        dst[offset++] = 0;
        offset += signature.copy(dst, offset, 0, paramBytes);
      } else {
        offset += signature.copy(dst, offset, rPadding, paramBytes);
      }
      dst[offset++] = ENCODED_TAG_INT;
      dst[offset++] = sLength;
      if (sPadding < 0) {
        dst[offset++] = 0;
        signature.copy(dst, offset, paramBytes);
      } else {
        signature.copy(dst, offset, paramBytes + sPadding);
      }
      return dst;
    }
    module.exports = {
      derToJose,
      joseToDer
    };
  }
});

// ../../node_modules/buffer-equal-constant-time/index.js
var require_buffer_equal_constant_time = __commonJS({
  "../../node_modules/buffer-equal-constant-time/index.js"(exports, module) {
    "use strict";
    var Buffer2 = __require("buffer").Buffer;
    var SlowBuffer = __require("buffer").SlowBuffer;
    module.exports = bufferEq;
    function bufferEq(a, b) {
      if (!Buffer2.isBuffer(a) || !Buffer2.isBuffer(b)) {
        return false;
      }
      if (a.length !== b.length) {
        return false;
      }
      var c = 0;
      for (var i = 0; i < a.length; i++) {
        c |= a[i] ^ b[i];
      }
      return c === 0;
    }
    bufferEq.install = function() {
      Buffer2.prototype.equal = SlowBuffer.prototype.equal = function equal(that) {
        return bufferEq(this, that);
      };
    };
    var origBufEqual = Buffer2.prototype.equal;
    var origSlowBufEqual = SlowBuffer.prototype.equal;
    bufferEq.restore = function() {
      Buffer2.prototype.equal = origBufEqual;
      SlowBuffer.prototype.equal = origSlowBufEqual;
    };
  }
});

// ../../node_modules/jwa/index.js
var require_jwa = __commonJS({
  "../../node_modules/jwa/index.js"(exports, module) {
    var Buffer2 = require_safe_buffer().Buffer;
    var crypto4 = __require("crypto");
    var formatEcdsa = require_ecdsa_sig_formatter();
    var util = __require("util");
    var MSG_INVALID_ALGORITHM = '"%s" is not a valid algorithm.\n  Supported algorithms are:\n  "HS256", "HS384", "HS512", "RS256", "RS384", "RS512", "PS256", "PS384", "PS512", "ES256", "ES384", "ES512" and "none".';
    var MSG_INVALID_SECRET = "secret must be a string or buffer";
    var MSG_INVALID_VERIFIER_KEY = "key must be a string or a buffer";
    var MSG_INVALID_SIGNER_KEY = "key must be a string, a buffer or an object";
    var supportsKeyObjects = typeof crypto4.createPublicKey === "function";
    if (supportsKeyObjects) {
      MSG_INVALID_VERIFIER_KEY += " or a KeyObject";
      MSG_INVALID_SECRET += "or a KeyObject";
    }
    function checkIsPublicKey(key) {
      if (Buffer2.isBuffer(key)) {
        return;
      }
      if (typeof key === "string") {
        return;
      }
      if (!supportsKeyObjects) {
        throw typeError(MSG_INVALID_VERIFIER_KEY);
      }
      if (typeof key !== "object") {
        throw typeError(MSG_INVALID_VERIFIER_KEY);
      }
      if (typeof key.type !== "string") {
        throw typeError(MSG_INVALID_VERIFIER_KEY);
      }
      if (typeof key.asymmetricKeyType !== "string") {
        throw typeError(MSG_INVALID_VERIFIER_KEY);
      }
      if (typeof key.export !== "function") {
        throw typeError(MSG_INVALID_VERIFIER_KEY);
      }
    }
    function checkIsPrivateKey(key) {
      if (Buffer2.isBuffer(key)) {
        return;
      }
      if (typeof key === "string") {
        return;
      }
      if (typeof key === "object") {
        return;
      }
      throw typeError(MSG_INVALID_SIGNER_KEY);
    }
    function checkIsSecretKey(key) {
      if (Buffer2.isBuffer(key)) {
        return;
      }
      if (typeof key === "string") {
        return key;
      }
      if (!supportsKeyObjects) {
        throw typeError(MSG_INVALID_SECRET);
      }
      if (typeof key !== "object") {
        throw typeError(MSG_INVALID_SECRET);
      }
      if (key.type !== "secret") {
        throw typeError(MSG_INVALID_SECRET);
      }
      if (typeof key.export !== "function") {
        throw typeError(MSG_INVALID_SECRET);
      }
    }
    function fromBase64(base64) {
      return base64.replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
    }
    function toBase64(base64url) {
      base64url = base64url.toString();
      var padding = 4 - base64url.length % 4;
      if (padding !== 4) {
        for (var i = 0; i < padding; ++i) {
          base64url += "=";
        }
      }
      return base64url.replace(/\-/g, "+").replace(/_/g, "/");
    }
    function typeError(template) {
      var args = [].slice.call(arguments, 1);
      var errMsg = util.format.bind(util, template).apply(null, args);
      return new TypeError(errMsg);
    }
    function bufferOrString(obj) {
      return Buffer2.isBuffer(obj) || typeof obj === "string";
    }
    function normalizeInput(thing) {
      if (!bufferOrString(thing))
        thing = JSON.stringify(thing);
      return thing;
    }
    function createHmacSigner(bits) {
      return function sign(thing, secret) {
        checkIsSecretKey(secret);
        thing = normalizeInput(thing);
        var hmac = crypto4.createHmac("sha" + bits, secret);
        var sig = (hmac.update(thing), hmac.digest("base64"));
        return fromBase64(sig);
      };
    }
    var bufferEqual;
    var timingSafeEqual = "timingSafeEqual" in crypto4 ? function timingSafeEqual2(a, b) {
      if (a.byteLength !== b.byteLength) {
        return false;
      }
      return crypto4.timingSafeEqual(a, b);
    } : function timingSafeEqual2(a, b) {
      if (!bufferEqual) {
        bufferEqual = require_buffer_equal_constant_time();
      }
      return bufferEqual(a, b);
    };
    function createHmacVerifier(bits) {
      return function verify(thing, signature, secret) {
        var computedSig = createHmacSigner(bits)(thing, secret);
        return timingSafeEqual(Buffer2.from(signature), Buffer2.from(computedSig));
      };
    }
    function createKeySigner(bits) {
      return function sign(thing, privateKey) {
        checkIsPrivateKey(privateKey);
        thing = normalizeInput(thing);
        var signer = crypto4.createSign("RSA-SHA" + bits);
        var sig = (signer.update(thing), signer.sign(privateKey, "base64"));
        return fromBase64(sig);
      };
    }
    function createKeyVerifier(bits) {
      return function verify(thing, signature, publicKey) {
        checkIsPublicKey(publicKey);
        thing = normalizeInput(thing);
        signature = toBase64(signature);
        var verifier = crypto4.createVerify("RSA-SHA" + bits);
        verifier.update(thing);
        return verifier.verify(publicKey, signature, "base64");
      };
    }
    function createPSSKeySigner(bits) {
      return function sign(thing, privateKey) {
        checkIsPrivateKey(privateKey);
        thing = normalizeInput(thing);
        var signer = crypto4.createSign("RSA-SHA" + bits);
        var sig = (signer.update(thing), signer.sign({
          key: privateKey,
          padding: crypto4.constants.RSA_PKCS1_PSS_PADDING,
          saltLength: crypto4.constants.RSA_PSS_SALTLEN_DIGEST
        }, "base64"));
        return fromBase64(sig);
      };
    }
    function createPSSKeyVerifier(bits) {
      return function verify(thing, signature, publicKey) {
        checkIsPublicKey(publicKey);
        thing = normalizeInput(thing);
        signature = toBase64(signature);
        var verifier = crypto4.createVerify("RSA-SHA" + bits);
        verifier.update(thing);
        return verifier.verify({
          key: publicKey,
          padding: crypto4.constants.RSA_PKCS1_PSS_PADDING,
          saltLength: crypto4.constants.RSA_PSS_SALTLEN_DIGEST
        }, signature, "base64");
      };
    }
    function createECDSASigner(bits) {
      var inner = createKeySigner(bits);
      return function sign() {
        var signature = inner.apply(null, arguments);
        signature = formatEcdsa.derToJose(signature, "ES" + bits);
        return signature;
      };
    }
    function createECDSAVerifer(bits) {
      var inner = createKeyVerifier(bits);
      return function verify(thing, signature, publicKey) {
        signature = formatEcdsa.joseToDer(signature, "ES" + bits).toString("base64");
        var result = inner(thing, signature, publicKey);
        return result;
      };
    }
    function createNoneSigner() {
      return function sign() {
        return "";
      };
    }
    function createNoneVerifier() {
      return function verify(thing, signature) {
        return signature === "";
      };
    }
    module.exports = function jwa(algorithm) {
      var signerFactories = {
        hs: createHmacSigner,
        rs: createKeySigner,
        ps: createPSSKeySigner,
        es: createECDSASigner,
        none: createNoneSigner
      };
      var verifierFactories = {
        hs: createHmacVerifier,
        rs: createKeyVerifier,
        ps: createPSSKeyVerifier,
        es: createECDSAVerifer,
        none: createNoneVerifier
      };
      var match = algorithm.match(/^(RS|PS|ES|HS)(256|384|512)$|^(none)$/);
      if (!match)
        throw typeError(MSG_INVALID_ALGORITHM, algorithm);
      var algo = (match[1] || match[3]).toLowerCase();
      var bits = match[2];
      return {
        sign: signerFactories[algo](bits),
        verify: verifierFactories[algo](bits)
      };
    };
  }
});

// ../../node_modules/jws/lib/tostring.js
var require_tostring = __commonJS({
  "../../node_modules/jws/lib/tostring.js"(exports, module) {
    var Buffer2 = __require("buffer").Buffer;
    module.exports = function toString(obj) {
      if (typeof obj === "string")
        return obj;
      if (typeof obj === "number" || Buffer2.isBuffer(obj))
        return obj.toString();
      return JSON.stringify(obj);
    };
  }
});

// ../../node_modules/jws/lib/sign-stream.js
var require_sign_stream = __commonJS({
  "../../node_modules/jws/lib/sign-stream.js"(exports, module) {
    var Buffer2 = require_safe_buffer().Buffer;
    var DataStream = require_data_stream();
    var jwa = require_jwa();
    var Stream3 = __require("stream");
    var toString = require_tostring();
    var util = __require("util");
    function base64url(string, encoding) {
      return Buffer2.from(string, encoding).toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
    }
    function jwsSecuredInput(header2, payload, encoding) {
      encoding = encoding || "utf8";
      var encodedHeader = base64url(toString(header2), "binary");
      var encodedPayload = base64url(toString(payload), encoding);
      return util.format("%s.%s", encodedHeader, encodedPayload);
    }
    function jwsSign(opts) {
      var header2 = opts.header;
      var payload = opts.payload;
      var secretOrKey = opts.secret || opts.privateKey;
      var encoding = opts.encoding;
      var algo = jwa(header2.alg);
      var securedInput = jwsSecuredInput(header2, payload, encoding);
      var signature = algo.sign(securedInput, secretOrKey);
      return util.format("%s.%s", securedInput, signature);
    }
    function SignStream(opts) {
      var secret = opts.secret;
      secret = secret == null ? opts.privateKey : secret;
      secret = secret == null ? opts.key : secret;
      if (/^hs/i.test(opts.header.alg) === true && secret == null) {
        throw new TypeError("secret must be a string or buffer or a KeyObject");
      }
      var secretStream = new DataStream(secret);
      this.readable = true;
      this.header = opts.header;
      this.encoding = opts.encoding;
      this.secret = this.privateKey = this.key = secretStream;
      this.payload = new DataStream(opts.payload);
      this.secret.once("close", function() {
        if (!this.payload.writable && this.readable)
          this.sign();
      }.bind(this));
      this.payload.once("close", function() {
        if (!this.secret.writable && this.readable)
          this.sign();
      }.bind(this));
    }
    util.inherits(SignStream, Stream3);
    SignStream.prototype.sign = function sign() {
      try {
        var signature = jwsSign({
          header: this.header,
          payload: this.payload.buffer,
          secret: this.secret.buffer,
          encoding: this.encoding
        });
        this.emit("done", signature);
        this.emit("data", signature);
        this.emit("end");
        this.readable = false;
        return signature;
      } catch (e) {
        this.readable = false;
        this.emit("error", e);
        this.emit("close");
      }
    };
    SignStream.sign = jwsSign;
    module.exports = SignStream;
  }
});

// ../../node_modules/jws/lib/verify-stream.js
var require_verify_stream = __commonJS({
  "../../node_modules/jws/lib/verify-stream.js"(exports, module) {
    var Buffer2 = require_safe_buffer().Buffer;
    var DataStream = require_data_stream();
    var jwa = require_jwa();
    var Stream3 = __require("stream");
    var toString = require_tostring();
    var util = __require("util");
    var JWS_REGEX = /^[a-zA-Z0-9\-_]+?\.[a-zA-Z0-9\-_]+?\.([a-zA-Z0-9\-_]+)?$/;
    function isObject(thing) {
      return Object.prototype.toString.call(thing) === "[object Object]";
    }
    function safeJsonParse(thing) {
      if (isObject(thing))
        return thing;
      try {
        return JSON.parse(thing);
      } catch (e) {
        return void 0;
      }
    }
    function headerFromJWS(jwsSig) {
      var encodedHeader = jwsSig.split(".", 1)[0];
      return safeJsonParse(Buffer2.from(encodedHeader, "base64").toString("binary"));
    }
    function securedInputFromJWS(jwsSig) {
      return jwsSig.split(".", 2).join(".");
    }
    function signatureFromJWS(jwsSig) {
      return jwsSig.split(".")[2];
    }
    function payloadFromJWS(jwsSig, encoding) {
      encoding = encoding || "utf8";
      var payload = jwsSig.split(".")[1];
      return Buffer2.from(payload, "base64").toString(encoding);
    }
    function isValidJws(string) {
      return JWS_REGEX.test(string) && !!headerFromJWS(string);
    }
    function jwsVerify(jwsSig, algorithm, secretOrKey) {
      if (!algorithm) {
        var err = new Error("Missing algorithm parameter for jws.verify");
        err.code = "MISSING_ALGORITHM";
        throw err;
      }
      jwsSig = toString(jwsSig);
      var signature = signatureFromJWS(jwsSig);
      var securedInput = securedInputFromJWS(jwsSig);
      var algo = jwa(algorithm);
      return algo.verify(securedInput, signature, secretOrKey);
    }
    function jwsDecode(jwsSig, opts) {
      opts = opts || {};
      jwsSig = toString(jwsSig);
      if (!isValidJws(jwsSig))
        return null;
      var header2 = headerFromJWS(jwsSig);
      if (!header2)
        return null;
      var payload = payloadFromJWS(jwsSig);
      if (header2.typ === "JWT" || opts.json)
        payload = JSON.parse(payload, opts.encoding);
      return {
        header: header2,
        payload,
        signature: signatureFromJWS(jwsSig)
      };
    }
    function VerifyStream(opts) {
      opts = opts || {};
      var secretOrKey = opts.secret;
      secretOrKey = secretOrKey == null ? opts.publicKey : secretOrKey;
      secretOrKey = secretOrKey == null ? opts.key : secretOrKey;
      if (/^hs/i.test(opts.algorithm) === true && secretOrKey == null) {
        throw new TypeError("secret must be a string or buffer or a KeyObject");
      }
      var secretStream = new DataStream(secretOrKey);
      this.readable = true;
      this.algorithm = opts.algorithm;
      this.encoding = opts.encoding;
      this.secret = this.publicKey = this.key = secretStream;
      this.signature = new DataStream(opts.signature);
      this.secret.once("close", function() {
        if (!this.signature.writable && this.readable)
          this.verify();
      }.bind(this));
      this.signature.once("close", function() {
        if (!this.secret.writable && this.readable)
          this.verify();
      }.bind(this));
    }
    util.inherits(VerifyStream, Stream3);
    VerifyStream.prototype.verify = function verify() {
      try {
        var valid = jwsVerify(this.signature.buffer, this.algorithm, this.key.buffer);
        var obj = jwsDecode(this.signature.buffer, this.encoding);
        this.emit("done", valid, obj);
        this.emit("data", valid);
        this.emit("end");
        this.readable = false;
        return valid;
      } catch (e) {
        this.readable = false;
        this.emit("error", e);
        this.emit("close");
      }
    };
    VerifyStream.decode = jwsDecode;
    VerifyStream.isValid = isValidJws;
    VerifyStream.verify = jwsVerify;
    module.exports = VerifyStream;
  }
});

// ../../node_modules/jws/index.js
var require_jws = __commonJS({
  "../../node_modules/jws/index.js"(exports) {
    var SignStream = require_sign_stream();
    var VerifyStream = require_verify_stream();
    var ALGORITHMS = [
      "HS256",
      "HS384",
      "HS512",
      "RS256",
      "RS384",
      "RS512",
      "PS256",
      "PS384",
      "PS512",
      "ES256",
      "ES384",
      "ES512"
    ];
    exports.ALGORITHMS = ALGORITHMS;
    exports.sign = SignStream.sign;
    exports.verify = VerifyStream.verify;
    exports.decode = VerifyStream.decode;
    exports.isValid = VerifyStream.isValid;
    exports.createSign = function createSign(opts) {
      return new SignStream(opts);
    };
    exports.createVerify = function createVerify(opts) {
      return new VerifyStream(opts);
    };
  }
});

// ../../node_modules/web-push/src/web-push-constants.js
var require_web_push_constants = __commonJS({
  "../../node_modules/web-push/src/web-push-constants.js"(exports, module) {
    "use strict";
    var WebPushConstants = {};
    WebPushConstants.supportedContentEncodings = {
      AES_GCM: "aesgcm",
      AES_128_GCM: "aes128gcm"
    };
    WebPushConstants.supportedUrgency = {
      VERY_LOW: "very-low",
      LOW: "low",
      NORMAL: "normal",
      HIGH: "high"
    };
    module.exports = WebPushConstants;
  }
});

// ../../node_modules/web-push/src/urlsafe-base64-helper.js
var require_urlsafe_base64_helper = __commonJS({
  "../../node_modules/web-push/src/urlsafe-base64-helper.js"(exports, module) {
    "use strict";
    function validate(base64) {
      return /^[A-Za-z0-9\-_]+$/.test(base64);
    }
    module.exports = {
      validate
    };
  }
});

// ../../node_modules/web-push/src/vapid-helper.js
var require_vapid_helper = __commonJS({
  "../../node_modules/web-push/src/vapid-helper.js"(exports, module) {
    "use strict";
    var crypto4 = __require("crypto");
    var asn1 = require_asn1();
    var jws = require_jws();
    var { URL: URL2 } = __require("url");
    var WebPushConstants = require_web_push_constants();
    var urlBase64Helper = require_urlsafe_base64_helper();
    var DEFAULT_EXPIRATION_SECONDS = 12 * 60 * 60;
    var MAX_EXPIRATION_SECONDS = 24 * 60 * 60;
    var ECPrivateKeyASN = asn1.define("ECPrivateKey", function() {
      this.seq().obj(
        this.key("version").int(),
        this.key("privateKey").octstr(),
        this.key("parameters").explicit(0).objid().optional(),
        this.key("publicKey").explicit(1).bitstr().optional()
      );
    });
    function toPEM(key) {
      return ECPrivateKeyASN.encode({
        version: 1,
        privateKey: key,
        parameters: [1, 2, 840, 10045, 3, 1, 7]
        // prime256v1
      }, "pem", {
        label: "EC PRIVATE KEY"
      });
    }
    function generateVAPIDKeys() {
      const curve = crypto4.createECDH("prime256v1");
      curve.generateKeys();
      let publicKeyBuffer = curve.getPublicKey();
      let privateKeyBuffer = curve.getPrivateKey();
      if (privateKeyBuffer.length < 32) {
        const padding = Buffer.alloc(32 - privateKeyBuffer.length);
        padding.fill(0);
        privateKeyBuffer = Buffer.concat([padding, privateKeyBuffer]);
      }
      if (publicKeyBuffer.length < 65) {
        const padding = Buffer.alloc(65 - publicKeyBuffer.length);
        padding.fill(0);
        publicKeyBuffer = Buffer.concat([padding, publicKeyBuffer]);
      }
      return {
        publicKey: publicKeyBuffer.toString("base64url"),
        privateKey: privateKeyBuffer.toString("base64url")
      };
    }
    function validateSubject(subject) {
      if (!subject) {
        throw new Error("No subject set in vapidDetails.subject.");
      }
      if (typeof subject !== "string" || subject.length === 0) {
        throw new Error("The subject value must be a string containing an https: URL or mailto: address. " + subject);
      }
      let subjectParseResult = null;
      try {
        subjectParseResult = new URL2(subject);
      } catch (err) {
        throw new Error("Vapid subject is not a valid URL. " + subject);
      }
      if (!["https:", "mailto:"].includes(subjectParseResult.protocol)) {
        throw new Error("Vapid subject is not an https: or mailto: URL. " + subject);
      }
      if (subjectParseResult.hostname === "localhost") {
        console.warn("Vapid subject points to a localhost web URI, which is unsupported by Apple's push notification server and will result in a BadJwtToken error when sending notifications.");
      }
    }
    function validatePublicKey(publicKey) {
      if (!publicKey) {
        throw new Error("No key set vapidDetails.publicKey");
      }
      if (typeof publicKey !== "string") {
        throw new Error("Vapid public key is must be a URL safe Base 64 encoded string.");
      }
      if (!urlBase64Helper.validate(publicKey)) {
        throw new Error('Vapid public key must be a URL safe Base 64 (without "=")');
      }
      publicKey = Buffer.from(publicKey, "base64url");
      if (publicKey.length !== 65) {
        throw new Error("Vapid public key should be 65 bytes long when decoded.");
      }
    }
    function validatePrivateKey(privateKey) {
      if (!privateKey) {
        throw new Error("No key set in vapidDetails.privateKey");
      }
      if (typeof privateKey !== "string") {
        throw new Error("Vapid private key must be a URL safe Base 64 encoded string.");
      }
      if (!urlBase64Helper.validate(privateKey)) {
        throw new Error('Vapid private key must be a URL safe Base 64 (without "=")');
      }
      privateKey = Buffer.from(privateKey, "base64url");
      if (privateKey.length !== 32) {
        throw new Error("Vapid private key should be 32 bytes long when decoded.");
      }
    }
    function getFutureExpirationTimestamp(numSeconds) {
      const futureExp = /* @__PURE__ */ new Date();
      futureExp.setSeconds(futureExp.getSeconds() + numSeconds);
      return Math.floor(futureExp.getTime() / 1e3);
    }
    function validateExpiration(expiration) {
      if (!Number.isInteger(expiration)) {
        throw new Error("`expiration` value must be a number");
      }
      if (expiration < 0) {
        throw new Error("`expiration` must be a positive integer");
      }
      const maxExpirationTimestamp = getFutureExpirationTimestamp(MAX_EXPIRATION_SECONDS);
      if (expiration >= maxExpirationTimestamp) {
        throw new Error("`expiration` value is greater than maximum of 24 hours");
      }
    }
    function getVapidHeaders(audience, subject, publicKey, privateKey, contentEncoding, expiration) {
      if (!audience) {
        throw new Error("No audience could be generated for VAPID.");
      }
      if (typeof audience !== "string" || audience.length === 0) {
        throw new Error("The audience value must be a string containing the origin of a push service. " + audience);
      }
      try {
        new URL2(audience);
      } catch (err) {
        throw new Error("VAPID audience is not a url. " + audience);
      }
      validateSubject(subject);
      validatePublicKey(publicKey);
      validatePrivateKey(privateKey);
      privateKey = Buffer.from(privateKey, "base64url");
      if (expiration) {
        validateExpiration(expiration);
      } else {
        expiration = getFutureExpirationTimestamp(DEFAULT_EXPIRATION_SECONDS);
      }
      const header2 = {
        typ: "JWT",
        alg: "ES256"
      };
      const jwtPayload = {
        aud: audience,
        exp: expiration,
        sub: subject
      };
      const jwt = jws.sign({
        header: header2,
        payload: jwtPayload,
        privateKey: toPEM(privateKey)
      });
      if (contentEncoding === WebPushConstants.supportedContentEncodings.AES_128_GCM) {
        return {
          Authorization: "vapid t=" + jwt + ", k=" + publicKey
        };
      }
      if (contentEncoding === WebPushConstants.supportedContentEncodings.AES_GCM) {
        return {
          Authorization: "WebPush " + jwt,
          "Crypto-Key": "p256ecdsa=" + publicKey
        };
      }
      throw new Error("Unsupported encoding type specified.");
    }
    module.exports = {
      generateVAPIDKeys,
      getFutureExpirationTimestamp,
      getVapidHeaders,
      validateSubject,
      validatePublicKey,
      validatePrivateKey,
      validateExpiration
    };
  }
});

// ../../node_modules/http_ece/ece.js
var require_ece = __commonJS({
  "../../node_modules/http_ece/ece.js"(exports, module) {
    "use strict";
    var crypto4 = __require("crypto");
    var AES_GCM = "aes-128-gcm";
    var PAD_SIZE = { "aes128gcm": 1, "aesgcm": 2 };
    var TAG_LENGTH = 16;
    var KEY_LENGTH = 16;
    var NONCE_LENGTH = 12;
    var SHA_256_LENGTH = 32;
    var MODE_ENCRYPT = "encrypt";
    var MODE_DECRYPT = "decrypt";
    var keylog;
    if (process.env.ECE_KEYLOG === "1") {
      keylog = function(m, k) {
        console.warn(m + " [" + k.length + "]: " + k.toString("base64url"));
        return k;
      };
    } else {
      keylog = function(m, k) {
        return k;
      };
    }
    function decode(b) {
      if (typeof b === "string") {
        return Buffer.from(b, "base64url");
      }
      return b;
    }
    function HMAC_hash(key, input) {
      var hmac = crypto4.createHmac("sha256", key);
      hmac.update(input);
      return hmac.digest();
    }
    function HKDF_extract(salt, ikm) {
      keylog("salt", salt);
      keylog("ikm", ikm);
      return keylog("extract", HMAC_hash(salt, ikm));
    }
    function HKDF_expand(prk, info2, l) {
      keylog("prk", prk);
      keylog("info", info2);
      var output = Buffer.alloc(0);
      var T = Buffer.alloc(0);
      info2 = Buffer.from(info2, "ascii");
      var counter = 0;
      var cbuf = Buffer.alloc(1);
      while (output.length < l) {
        cbuf.writeUIntBE(++counter, 0, 1);
        T = HMAC_hash(prk, Buffer.concat([T, info2, cbuf]));
        output = Buffer.concat([output, T]);
      }
      return keylog("expand", output.slice(0, l));
    }
    function HKDF(salt, ikm, info2, len) {
      return HKDF_expand(HKDF_extract(salt, ikm), info2, len);
    }
    function info(base, context) {
      var result = Buffer.concat([
        Buffer.from("Content-Encoding: " + base + "\0", "ascii"),
        context
      ]);
      keylog("info " + base, result);
      return result;
    }
    function lengthPrefix(buffer) {
      var b = Buffer.concat([Buffer.alloc(2), buffer]);
      b.writeUIntBE(buffer.length, 0, 2);
      return b;
    }
    function extractDH(header2, mode) {
      var key = header2.privateKey;
      var senderPubKey, receiverPubKey;
      if (mode === MODE_ENCRYPT) {
        senderPubKey = key.getPublicKey();
        receiverPubKey = header2.dh;
      } else if (mode === MODE_DECRYPT) {
        senderPubKey = header2.dh;
        receiverPubKey = key.getPublicKey();
      } else {
        throw new Error("Unknown mode only " + MODE_ENCRYPT + " and " + MODE_DECRYPT + " supported");
      }
      return {
        secret: key.computeSecret(header2.dh),
        context: Buffer.concat([
          Buffer.from(header2.keylabel, "ascii"),
          Buffer.from([0]),
          lengthPrefix(receiverPubKey),
          // user agent
          lengthPrefix(senderPubKey)
          // application server
        ])
      };
    }
    function extractSecretAndContext(header2, mode) {
      var result = { secret: null, context: Buffer.alloc(0) };
      if (header2.key) {
        result.secret = header2.key;
        if (result.secret.length !== KEY_LENGTH) {
          throw new Error("An explicit key must be " + KEY_LENGTH + " bytes");
        }
      } else if (header2.dh) {
        result = extractDH(header2, mode);
      } else if (typeof header2.keyid !== void 0) {
        result.secret = header2.keymap[header2.keyid];
      }
      if (!result.secret) {
        throw new Error("Unable to determine key");
      }
      keylog("secret", result.secret);
      keylog("context", result.context);
      if (header2.authSecret) {
        result.secret = HKDF(
          header2.authSecret,
          result.secret,
          info("auth", Buffer.alloc(0)),
          SHA_256_LENGTH
        );
        keylog("authsecret", result.secret);
      }
      return result;
    }
    function webpushSecret(header2, mode) {
      if (!header2.authSecret) {
        throw new Error("No authentication secret for webpush");
      }
      keylog("authsecret", header2.authSecret);
      var remotePubKey, senderPubKey, receiverPubKey;
      if (mode === MODE_ENCRYPT) {
        senderPubKey = header2.privateKey.getPublicKey();
        remotePubKey = receiverPubKey = header2.dh;
      } else if (mode === MODE_DECRYPT) {
        remotePubKey = senderPubKey = header2.keyid;
        receiverPubKey = header2.privateKey.getPublicKey();
      } else {
        throw new Error("Unknown mode only " + MODE_ENCRYPT + " and " + MODE_DECRYPT + " supported");
      }
      keylog("remote pubkey", remotePubKey);
      keylog("sender pubkey", senderPubKey);
      keylog("receiver pubkey", receiverPubKey);
      return keylog(
        "secret dh",
        HKDF(
          header2.authSecret,
          header2.privateKey.computeSecret(remotePubKey),
          Buffer.concat([
            Buffer.from("WebPush: info\0"),
            receiverPubKey,
            senderPubKey
          ]),
          SHA_256_LENGTH
        )
      );
    }
    function extractSecret(header2, mode, keyLookupCallback) {
      if (keyLookupCallback) {
        if (!isFunction(keyLookupCallback)) {
          throw new Error("Callback is not a function");
        }
      }
      if (header2.key) {
        if (header2.key.length !== KEY_LENGTH) {
          throw new Error("An explicit key must be " + KEY_LENGTH + " bytes");
        }
        return keylog("secret key", header2.key);
      }
      if (!header2.privateKey) {
        if (!keyLookupCallback) {
          var key = header2.keymap && header2.keymap[header2.keyid];
        } else {
          var key = keyLookupCallback(header2.keyid);
        }
        if (!key) {
          throw new Error('No saved key (keyid: "' + header2.keyid + '")');
        }
        return key;
      }
      return webpushSecret(header2, mode);
    }
    function deriveKeyAndNonce(header2, mode, lookupKeyCallback) {
      if (!header2.salt) {
        throw new Error("must include a salt parameter for " + header2.version);
      }
      var keyInfo;
      var nonceInfo;
      var secret;
      if (header2.version === "aesgcm") {
        var s = extractSecretAndContext(header2, mode, lookupKeyCallback);
        keyInfo = info("aesgcm", s.context);
        nonceInfo = info("nonce", s.context);
        secret = s.secret;
      } else if (header2.version === "aes128gcm") {
        keyInfo = Buffer.from("Content-Encoding: aes128gcm\0");
        nonceInfo = Buffer.from("Content-Encoding: nonce\0");
        secret = extractSecret(header2, mode, lookupKeyCallback);
      } else {
        throw new Error("Unable to set context for mode " + header2.version);
      }
      var prk = HKDF_extract(header2.salt, secret);
      var result = {
        key: HKDF_expand(prk, keyInfo, KEY_LENGTH),
        nonce: HKDF_expand(prk, nonceInfo, NONCE_LENGTH)
      };
      keylog("key", result.key);
      keylog("nonce base", result.nonce);
      return result;
    }
    function parseParams(params) {
      var header2 = {};
      header2.version = params.version || "aes128gcm";
      header2.rs = parseInt(params.rs, 10);
      if (isNaN(header2.rs)) {
        header2.rs = 4096;
      }
      var overhead = PAD_SIZE[header2.version];
      if (header2.version === "aes128gcm") {
        overhead += TAG_LENGTH;
      }
      if (header2.rs <= overhead) {
        throw new Error("The rs parameter has to be greater than " + overhead);
      }
      if (params.salt) {
        header2.salt = decode(params.salt);
        if (header2.salt.length !== KEY_LENGTH) {
          throw new Error("The salt parameter must be " + KEY_LENGTH + " bytes");
        }
      }
      header2.keyid = params.keyid;
      if (params.key) {
        header2.key = decode(params.key);
      } else {
        header2.privateKey = params.privateKey;
        if (!header2.privateKey) {
          header2.keymap = params.keymap;
        }
        if (header2.version !== "aes128gcm") {
          header2.keylabel = params.keylabel || "P-256";
        }
        if (params.dh) {
          header2.dh = decode(params.dh);
        }
      }
      if (params.authSecret) {
        header2.authSecret = decode(params.authSecret);
      }
      return header2;
    }
    function generateNonce(base, counter) {
      var nonce = Buffer.from(base);
      var m = nonce.readUIntBE(nonce.length - 6, 6);
      var x = ((m ^ counter) & 16777215) + ((m / 16777216 ^ counter / 16777216) & 16777215) * 16777216;
      nonce.writeUIntBE(x, nonce.length - 6, 6);
      keylog("nonce" + counter, nonce);
      return nonce;
    }
    function readHeader(buffer, header2) {
      var idsz = buffer.readUIntBE(20, 1);
      header2.salt = buffer.slice(0, KEY_LENGTH);
      header2.rs = buffer.readUIntBE(KEY_LENGTH, 4);
      header2.keyid = buffer.slice(21, 21 + idsz);
      return 21 + idsz;
    }
    function unpadLegacy(data, version) {
      var padSize = PAD_SIZE[version];
      var pad = data.readUIntBE(0, padSize);
      if (pad + padSize > data.length) {
        throw new Error("padding exceeds block size");
      }
      keylog("padding", data.slice(0, padSize + pad));
      var padCheck = Buffer.alloc(pad);
      padCheck.fill(0);
      if (padCheck.compare(data.slice(padSize, padSize + pad)) !== 0) {
        throw new Error("invalid padding");
      }
      return data.slice(padSize + pad);
    }
    function unpad(data, last) {
      var i = data.length - 1;
      while (i >= 0) {
        if (data[i]) {
          if (last) {
            if (data[i] !== 2) {
              throw new Error("last record needs to start padding with a 2");
            }
          } else {
            if (data[i] !== 1) {
              throw new Error("last record needs to start padding with a 2");
            }
          }
          return data.slice(0, i);
        }
        --i;
      }
      throw new Error("all zero plaintext");
    }
    function decryptRecord(key, counter, buffer, header2, last) {
      keylog("decrypt", buffer);
      var nonce = generateNonce(key.nonce, counter);
      var gcm = crypto4.createDecipheriv(AES_GCM, key.key, nonce);
      gcm.setAuthTag(buffer.slice(buffer.length - TAG_LENGTH));
      var data = gcm.update(buffer.slice(0, buffer.length - TAG_LENGTH));
      data = Buffer.concat([data, gcm.final()]);
      keylog("decrypted", data);
      if (header2.version !== "aes128gcm") {
        return unpadLegacy(data, header2.version);
      }
      return unpad(data, last);
    }
    function decrypt(buffer, params, keyLookupCallback) {
      var header2 = parseParams(params);
      if (header2.version === "aes128gcm") {
        var headerLength = readHeader(buffer, header2);
        buffer = buffer.slice(headerLength);
      }
      var key = deriveKeyAndNonce(header2, MODE_DECRYPT, keyLookupCallback);
      var start = 0;
      var result = Buffer.alloc(0);
      var chunkSize = header2.rs;
      if (header2.version !== "aes128gcm") {
        chunkSize += TAG_LENGTH;
      }
      for (var i = 0; start < buffer.length; ++i) {
        var end = start + chunkSize;
        if (header2.version !== "aes128gcm" && end === buffer.length) {
          throw new Error("Truncated payload");
        }
        end = Math.min(end, buffer.length);
        if (end - start <= TAG_LENGTH) {
          throw new Error("Invalid block: too small at " + i);
        }
        var block = decryptRecord(
          key,
          i,
          buffer.slice(start, end),
          header2,
          end >= buffer.length
        );
        result = Buffer.concat([result, block]);
        start = end;
      }
      return result;
    }
    function encryptRecord(key, counter, buffer, pad, header2, last) {
      keylog("encrypt", buffer);
      pad = pad || 0;
      var nonce = generateNonce(key.nonce, counter);
      var gcm = crypto4.createCipheriv(AES_GCM, key.key, nonce);
      var ciphertext = [];
      var padSize = PAD_SIZE[header2.version];
      var padding = Buffer.alloc(pad + padSize);
      padding.fill(0);
      if (header2.version !== "aes128gcm") {
        padding.writeUIntBE(pad, 0, padSize);
        keylog("padding", padding);
        ciphertext.push(gcm.update(padding));
        ciphertext.push(gcm.update(buffer));
        if (!last && padding.length + buffer.length < header2.rs) {
          throw new Error("Unable to pad to record size");
        }
      } else {
        ciphertext.push(gcm.update(buffer));
        padding.writeUIntBE(last ? 2 : 1, 0, 1);
        keylog("padding", padding);
        ciphertext.push(gcm.update(padding));
      }
      gcm.final();
      var tag = gcm.getAuthTag();
      if (tag.length !== TAG_LENGTH) {
        throw new Error("invalid tag generated");
      }
      ciphertext.push(tag);
      return keylog("encrypted", Buffer.concat(ciphertext));
    }
    function writeHeader(header2) {
      var ints = Buffer.alloc(5);
      var keyid = Buffer.from(header2.keyid || []);
      if (keyid.length > 255) {
        throw new Error("keyid is too large");
      }
      ints.writeUIntBE(header2.rs, 0, 4);
      ints.writeUIntBE(keyid.length, 4, 1);
      return Buffer.concat([header2.salt, ints, keyid]);
    }
    function encrypt(buffer, params, keyLookupCallback) {
      if (!Buffer.isBuffer(buffer)) {
        throw new Error("buffer argument must be a Buffer");
      }
      var header2 = parseParams(params);
      if (!header2.salt) {
        header2.salt = crypto4.randomBytes(KEY_LENGTH);
      }
      var result;
      if (header2.version === "aes128gcm") {
        if (header2.privateKey && !header2.keyid) {
          header2.keyid = header2.privateKey.getPublicKey();
        }
        result = writeHeader(header2);
      } else {
        result = Buffer.alloc(0);
      }
      var key = deriveKeyAndNonce(header2, MODE_ENCRYPT, keyLookupCallback);
      var start = 0;
      var padSize = PAD_SIZE[header2.version];
      var overhead = padSize;
      if (header2.version === "aes128gcm") {
        overhead += TAG_LENGTH;
      }
      var pad = isNaN(parseInt(params.pad, 10)) ? 0 : parseInt(params.pad, 10);
      var counter = 0;
      var last = false;
      while (!last) {
        var recordPad = Math.min(header2.rs - overhead - 1, pad);
        if (header2.version !== "aes128gcm") {
          recordPad = Math.min((1 << padSize * 8) - 1, recordPad);
        }
        if (pad > 0 && recordPad === 0) {
          ++recordPad;
        }
        pad -= recordPad;
        var end = start + header2.rs - overhead - recordPad;
        if (header2.version !== "aes128gcm") {
          last = end > buffer.length;
        } else {
          last = end >= buffer.length;
        }
        last = last && pad <= 0;
        var block = encryptRecord(
          key,
          counter,
          buffer.slice(start, end),
          recordPad,
          header2,
          last
        );
        result = Buffer.concat([result, block]);
        start = end;
        ++counter;
      }
      return result;
    }
    function isFunction(object) {
      return typeof object === "function";
    }
    module.exports = {
      decrypt,
      encrypt
    };
  }
});

// ../../node_modules/web-push/src/encryption-helper.js
var require_encryption_helper = __commonJS({
  "../../node_modules/web-push/src/encryption-helper.js"(exports, module) {
    "use strict";
    var crypto4 = __require("crypto");
    var ece = require_ece();
    var encrypt = function(userPublicKey, userAuth, payload, contentEncoding) {
      if (!userPublicKey) {
        throw new Error("No user public key provided for encryption.");
      }
      if (typeof userPublicKey !== "string") {
        throw new Error("The subscription p256dh value must be a string.");
      }
      if (Buffer.from(userPublicKey, "base64url").length !== 65) {
        throw new Error("The subscription p256dh value should be 65 bytes long.");
      }
      if (!userAuth) {
        throw new Error("No user auth provided for encryption.");
      }
      if (typeof userAuth !== "string") {
        throw new Error("The subscription auth key must be a string.");
      }
      if (Buffer.from(userAuth, "base64url").length < 16) {
        throw new Error("The subscription auth key should be at least 16 bytes long");
      }
      if (typeof payload !== "string" && !Buffer.isBuffer(payload)) {
        throw new Error("Payload must be either a string or a Node Buffer.");
      }
      if (typeof payload === "string" || payload instanceof String) {
        payload = Buffer.from(payload);
      }
      const localCurve = crypto4.createECDH("prime256v1");
      const localPublicKey = localCurve.generateKeys();
      const salt = crypto4.randomBytes(16).toString("base64url");
      const cipherText = ece.encrypt(payload, {
        version: contentEncoding,
        dh: userPublicKey,
        privateKey: localCurve,
        salt,
        authSecret: userAuth
      });
      return {
        localPublicKey,
        salt,
        cipherText
      };
    };
    module.exports = {
      encrypt
    };
  }
});

// ../../node_modules/web-push/src/web-push-error.js
var require_web_push_error = __commonJS({
  "../../node_modules/web-push/src/web-push-error.js"(exports, module) {
    "use strict";
    function WebPushError(message, statusCode, headers, body, endpoint) {
      Error.captureStackTrace(this, this.constructor);
      this.name = this.constructor.name;
      this.message = message;
      this.statusCode = statusCode;
      this.headers = headers;
      this.body = body;
      this.endpoint = endpoint;
    }
    __require("util").inherits(WebPushError, Error);
    module.exports = WebPushError;
  }
});

// ../../node_modules/ms/index.js
var require_ms = __commonJS({
  "../../node_modules/ms/index.js"(exports, module) {
    var s = 1e3;
    var m = s * 60;
    var h = m * 60;
    var d = h * 24;
    var w = d * 7;
    var y = d * 365.25;
    module.exports = function(val, options) {
      options = options || {};
      var type = typeof val;
      if (type === "string" && val.length > 0) {
        return parse(val);
      } else if (type === "number" && isFinite(val)) {
        return options.long ? fmtLong(val) : fmtShort(val);
      }
      throw new Error(
        "val is not a non-empty string or a valid number. val=" + JSON.stringify(val)
      );
    };
    function parse(str) {
      str = String(str);
      if (str.length > 100) {
        return;
      }
      var match = /^(-?(?:\d+)?\.?\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i.exec(
        str
      );
      if (!match) {
        return;
      }
      var n = parseFloat(match[1]);
      var type = (match[2] || "ms").toLowerCase();
      switch (type) {
        case "years":
        case "year":
        case "yrs":
        case "yr":
        case "y":
          return n * y;
        case "weeks":
        case "week":
        case "w":
          return n * w;
        case "days":
        case "day":
        case "d":
          return n * d;
        case "hours":
        case "hour":
        case "hrs":
        case "hr":
        case "h":
          return n * h;
        case "minutes":
        case "minute":
        case "mins":
        case "min":
        case "m":
          return n * m;
        case "seconds":
        case "second":
        case "secs":
        case "sec":
        case "s":
          return n * s;
        case "milliseconds":
        case "millisecond":
        case "msecs":
        case "msec":
        case "ms":
          return n;
        default:
          return void 0;
      }
    }
    function fmtShort(ms) {
      var msAbs = Math.abs(ms);
      if (msAbs >= d) {
        return Math.round(ms / d) + "d";
      }
      if (msAbs >= h) {
        return Math.round(ms / h) + "h";
      }
      if (msAbs >= m) {
        return Math.round(ms / m) + "m";
      }
      if (msAbs >= s) {
        return Math.round(ms / s) + "s";
      }
      return ms + "ms";
    }
    function fmtLong(ms) {
      var msAbs = Math.abs(ms);
      if (msAbs >= d) {
        return plural(ms, msAbs, d, "day");
      }
      if (msAbs >= h) {
        return plural(ms, msAbs, h, "hour");
      }
      if (msAbs >= m) {
        return plural(ms, msAbs, m, "minute");
      }
      if (msAbs >= s) {
        return plural(ms, msAbs, s, "second");
      }
      return ms + " ms";
    }
    function plural(ms, msAbs, n, name) {
      var isPlural = msAbs >= n * 1.5;
      return Math.round(ms / n) + " " + name + (isPlural ? "s" : "");
    }
  }
});

// ../../node_modules/debug/src/common.js
var require_common = __commonJS({
  "../../node_modules/debug/src/common.js"(exports, module) {
    function setup(env) {
      createDebug.debug = createDebug;
      createDebug.default = createDebug;
      createDebug.coerce = coerce;
      createDebug.disable = disable;
      createDebug.enable = enable;
      createDebug.enabled = enabled;
      createDebug.humanize = require_ms();
      createDebug.destroy = destroy;
      Object.keys(env).forEach((key) => {
        createDebug[key] = env[key];
      });
      createDebug.names = [];
      createDebug.skips = [];
      createDebug.formatters = {};
      function selectColor(namespace) {
        let hash = 0;
        for (let i = 0; i < namespace.length; i++) {
          hash = (hash << 5) - hash + namespace.charCodeAt(i);
          hash |= 0;
        }
        return createDebug.colors[Math.abs(hash) % createDebug.colors.length];
      }
      createDebug.selectColor = selectColor;
      function createDebug(namespace) {
        let prevTime;
        let enableOverride = null;
        let namespacesCache;
        let enabledCache;
        function debug(...args) {
          if (!debug.enabled) {
            return;
          }
          const self = debug;
          const curr = Number(/* @__PURE__ */ new Date());
          const ms = curr - (prevTime || curr);
          self.diff = ms;
          self.prev = prevTime;
          self.curr = curr;
          prevTime = curr;
          args[0] = createDebug.coerce(args[0]);
          if (typeof args[0] !== "string") {
            args.unshift("%O");
          }
          let index = 0;
          args[0] = args[0].replace(/%([a-zA-Z%])/g, (match, format) => {
            if (match === "%%") {
              return "%";
            }
            index++;
            const formatter = createDebug.formatters[format];
            if (typeof formatter === "function") {
              const val = args[index];
              match = formatter.call(self, val);
              args.splice(index, 1);
              index--;
            }
            return match;
          });
          createDebug.formatArgs.call(self, args);
          const logFn = self.log || createDebug.log;
          logFn.apply(self, args);
        }
        debug.namespace = namespace;
        debug.useColors = createDebug.useColors();
        debug.color = createDebug.selectColor(namespace);
        debug.extend = extend;
        debug.destroy = createDebug.destroy;
        Object.defineProperty(debug, "enabled", {
          enumerable: true,
          configurable: false,
          get: () => {
            if (enableOverride !== null) {
              return enableOverride;
            }
            if (namespacesCache !== createDebug.namespaces) {
              namespacesCache = createDebug.namespaces;
              enabledCache = createDebug.enabled(namespace);
            }
            return enabledCache;
          },
          set: (v) => {
            enableOverride = v;
          }
        });
        if (typeof createDebug.init === "function") {
          createDebug.init(debug);
        }
        return debug;
      }
      function extend(namespace, delimiter) {
        const newDebug = createDebug(this.namespace + (typeof delimiter === "undefined" ? ":" : delimiter) + namespace);
        newDebug.log = this.log;
        return newDebug;
      }
      function enable(namespaces) {
        createDebug.save(namespaces);
        createDebug.namespaces = namespaces;
        createDebug.names = [];
        createDebug.skips = [];
        const split = (typeof namespaces === "string" ? namespaces : "").trim().replace(/\s+/g, ",").split(",").filter(Boolean);
        for (const ns of split) {
          if (ns[0] === "-") {
            createDebug.skips.push(ns.slice(1));
          } else {
            createDebug.names.push(ns);
          }
        }
      }
      function matchesTemplate(search, template) {
        let searchIndex = 0;
        let templateIndex = 0;
        let starIndex = -1;
        let matchIndex = 0;
        while (searchIndex < search.length) {
          if (templateIndex < template.length && (template[templateIndex] === search[searchIndex] || template[templateIndex] === "*")) {
            if (template[templateIndex] === "*") {
              starIndex = templateIndex;
              matchIndex = searchIndex;
              templateIndex++;
            } else {
              searchIndex++;
              templateIndex++;
            }
          } else if (starIndex !== -1) {
            templateIndex = starIndex + 1;
            matchIndex++;
            searchIndex = matchIndex;
          } else {
            return false;
          }
        }
        while (templateIndex < template.length && template[templateIndex] === "*") {
          templateIndex++;
        }
        return templateIndex === template.length;
      }
      function disable() {
        const namespaces = [
          ...createDebug.names,
          ...createDebug.skips.map((namespace) => "-" + namespace)
        ].join(",");
        createDebug.enable("");
        return namespaces;
      }
      function enabled(name) {
        for (const skip of createDebug.skips) {
          if (matchesTemplate(name, skip)) {
            return false;
          }
        }
        for (const ns of createDebug.names) {
          if (matchesTemplate(name, ns)) {
            return true;
          }
        }
        return false;
      }
      function coerce(val) {
        if (val instanceof Error) {
          return val.stack || val.message;
        }
        return val;
      }
      function destroy() {
        console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.");
      }
      createDebug.enable(createDebug.load());
      return createDebug;
    }
    module.exports = setup;
  }
});

// ../../node_modules/debug/src/browser.js
var require_browser = __commonJS({
  "../../node_modules/debug/src/browser.js"(exports, module) {
    exports.formatArgs = formatArgs;
    exports.save = save;
    exports.load = load;
    exports.useColors = useColors;
    exports.storage = localstorage();
    exports.destroy = /* @__PURE__ */ (() => {
      let warned = false;
      return () => {
        if (!warned) {
          warned = true;
          console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.");
        }
      };
    })();
    exports.colors = [
      "#0000CC",
      "#0000FF",
      "#0033CC",
      "#0033FF",
      "#0066CC",
      "#0066FF",
      "#0099CC",
      "#0099FF",
      "#00CC00",
      "#00CC33",
      "#00CC66",
      "#00CC99",
      "#00CCCC",
      "#00CCFF",
      "#3300CC",
      "#3300FF",
      "#3333CC",
      "#3333FF",
      "#3366CC",
      "#3366FF",
      "#3399CC",
      "#3399FF",
      "#33CC00",
      "#33CC33",
      "#33CC66",
      "#33CC99",
      "#33CCCC",
      "#33CCFF",
      "#6600CC",
      "#6600FF",
      "#6633CC",
      "#6633FF",
      "#66CC00",
      "#66CC33",
      "#9900CC",
      "#9900FF",
      "#9933CC",
      "#9933FF",
      "#99CC00",
      "#99CC33",
      "#CC0000",
      "#CC0033",
      "#CC0066",
      "#CC0099",
      "#CC00CC",
      "#CC00FF",
      "#CC3300",
      "#CC3333",
      "#CC3366",
      "#CC3399",
      "#CC33CC",
      "#CC33FF",
      "#CC6600",
      "#CC6633",
      "#CC9900",
      "#CC9933",
      "#CCCC00",
      "#CCCC33",
      "#FF0000",
      "#FF0033",
      "#FF0066",
      "#FF0099",
      "#FF00CC",
      "#FF00FF",
      "#FF3300",
      "#FF3333",
      "#FF3366",
      "#FF3399",
      "#FF33CC",
      "#FF33FF",
      "#FF6600",
      "#FF6633",
      "#FF9900",
      "#FF9933",
      "#FFCC00",
      "#FFCC33"
    ];
    function useColors() {
      if (typeof window !== "undefined" && window.process && (window.process.type === "renderer" || window.process.__nwjs)) {
        return true;
      }
      if (typeof navigator !== "undefined" && navigator.userAgent && navigator.userAgent.toLowerCase().match(/(edge|trident)\/(\d+)/)) {
        return false;
      }
      let m;
      return typeof document !== "undefined" && document.documentElement && document.documentElement.style && document.documentElement.style.WebkitAppearance || // Is firebug? http://stackoverflow.com/a/398120/376773
      typeof window !== "undefined" && window.console && (window.console.firebug || window.console.exception && window.console.table) || // Is firefox >= v31?
      // https://developer.mozilla.org/en-US/docs/Tools/Web_Console#Styling_messages
      typeof navigator !== "undefined" && navigator.userAgent && (m = navigator.userAgent.toLowerCase().match(/firefox\/(\d+)/)) && parseInt(m[1], 10) >= 31 || // Double check webkit in userAgent just in case we are in a worker
      typeof navigator !== "undefined" && navigator.userAgent && navigator.userAgent.toLowerCase().match(/applewebkit\/(\d+)/);
    }
    function formatArgs(args) {
      args[0] = (this.useColors ? "%c" : "") + this.namespace + (this.useColors ? " %c" : " ") + args[0] + (this.useColors ? "%c " : " ") + "+" + module.exports.humanize(this.diff);
      if (!this.useColors) {
        return;
      }
      const c = "color: " + this.color;
      args.splice(1, 0, c, "color: inherit");
      let index = 0;
      let lastC = 0;
      args[0].replace(/%[a-zA-Z%]/g, (match) => {
        if (match === "%%") {
          return;
        }
        index++;
        if (match === "%c") {
          lastC = index;
        }
      });
      args.splice(lastC, 0, c);
    }
    exports.log = console.debug || console.log || (() => {
    });
    function save(namespaces) {
      try {
        if (namespaces) {
          exports.storage.setItem("debug", namespaces);
        } else {
          exports.storage.removeItem("debug");
        }
      } catch (error) {
      }
    }
    function load() {
      let r;
      try {
        r = exports.storage.getItem("debug") || exports.storage.getItem("DEBUG");
      } catch (error) {
      }
      if (!r && typeof process !== "undefined" && "env" in process) {
        r = process.env.DEBUG;
      }
      return r;
    }
    function localstorage() {
      try {
        return localStorage;
      } catch (error) {
      }
    }
    module.exports = require_common()(exports);
    var { formatters } = module.exports;
    formatters.j = function(v) {
      try {
        return JSON.stringify(v);
      } catch (error) {
        return "[UnexpectedJSONParseError]: " + error.message;
      }
    };
  }
});

// ../../node_modules/debug/src/node.js
var require_node2 = __commonJS({
  "../../node_modules/debug/src/node.js"(exports, module) {
    var tty = __require("tty");
    var util = __require("util");
    exports.init = init;
    exports.log = log;
    exports.formatArgs = formatArgs;
    exports.save = save;
    exports.load = load;
    exports.useColors = useColors;
    exports.destroy = util.deprecate(
      () => {
      },
      "Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`."
    );
    exports.colors = [6, 2, 3, 4, 5, 1];
    try {
      const supportsColor = __require("supports-color");
      if (supportsColor && (supportsColor.stderr || supportsColor).level >= 2) {
        exports.colors = [
          20,
          21,
          26,
          27,
          32,
          33,
          38,
          39,
          40,
          41,
          42,
          43,
          44,
          45,
          56,
          57,
          62,
          63,
          68,
          69,
          74,
          75,
          76,
          77,
          78,
          79,
          80,
          81,
          92,
          93,
          98,
          99,
          112,
          113,
          128,
          129,
          134,
          135,
          148,
          149,
          160,
          161,
          162,
          163,
          164,
          165,
          166,
          167,
          168,
          169,
          170,
          171,
          172,
          173,
          178,
          179,
          184,
          185,
          196,
          197,
          198,
          199,
          200,
          201,
          202,
          203,
          204,
          205,
          206,
          207,
          208,
          209,
          214,
          215,
          220,
          221
        ];
      }
    } catch (error) {
    }
    exports.inspectOpts = Object.keys(process.env).filter((key) => {
      return /^debug_/i.test(key);
    }).reduce((obj, key) => {
      const prop = key.substring(6).toLowerCase().replace(/_([a-z])/g, (_, k) => {
        return k.toUpperCase();
      });
      let val = process.env[key];
      if (/^(yes|on|true|enabled)$/i.test(val)) {
        val = true;
      } else if (/^(no|off|false|disabled)$/i.test(val)) {
        val = false;
      } else if (val === "null") {
        val = null;
      } else {
        val = Number(val);
      }
      obj[prop] = val;
      return obj;
    }, {});
    function useColors() {
      return "colors" in exports.inspectOpts ? Boolean(exports.inspectOpts.colors) : tty.isatty(process.stderr.fd);
    }
    function formatArgs(args) {
      const { namespace: name, useColors: useColors2 } = this;
      if (useColors2) {
        const c = this.color;
        const colorCode = "\x1B[3" + (c < 8 ? c : "8;5;" + c);
        const prefix = `  ${colorCode};1m${name} \x1B[0m`;
        args[0] = prefix + args[0].split("\n").join("\n" + prefix);
        args.push(colorCode + "m+" + module.exports.humanize(this.diff) + "\x1B[0m");
      } else {
        args[0] = getDate() + name + " " + args[0];
      }
    }
    function getDate() {
      if (exports.inspectOpts.hideDate) {
        return "";
      }
      return (/* @__PURE__ */ new Date()).toISOString() + " ";
    }
    function log(...args) {
      return process.stderr.write(util.formatWithOptions(exports.inspectOpts, ...args) + "\n");
    }
    function save(namespaces) {
      if (namespaces) {
        process.env.DEBUG = namespaces;
      } else {
        delete process.env.DEBUG;
      }
    }
    function load() {
      return process.env.DEBUG;
    }
    function init(debug) {
      debug.inspectOpts = {};
      const keys = Object.keys(exports.inspectOpts);
      for (let i = 0; i < keys.length; i++) {
        debug.inspectOpts[keys[i]] = exports.inspectOpts[keys[i]];
      }
    }
    module.exports = require_common()(exports);
    var { formatters } = module.exports;
    formatters.o = function(v) {
      this.inspectOpts.colors = this.useColors;
      return util.inspect(v, this.inspectOpts).split("\n").map((str) => str.trim()).join(" ");
    };
    formatters.O = function(v) {
      this.inspectOpts.colors = this.useColors;
      return util.inspect(v, this.inspectOpts);
    };
  }
});

// ../../node_modules/debug/src/index.js
var require_src = __commonJS({
  "../../node_modules/debug/src/index.js"(exports, module) {
    if (typeof process === "undefined" || process.type === "renderer" || process.browser === true || process.__nwjs) {
      module.exports = require_browser();
    } else {
      module.exports = require_node2();
    }
  }
});

// ../../node_modules/agent-base/dist/helpers.js
var require_helpers = __commonJS({
  "../../node_modules/agent-base/dist/helpers.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __setModuleDefault = exports && exports.__setModuleDefault || (Object.create ? (function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    }) : function(o, v) {
      o["default"] = v;
    });
    var __importStar = exports && exports.__importStar || function(mod) {
      if (mod && mod.__esModule) return mod;
      var result = {};
      if (mod != null) {
        for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
      }
      __setModuleDefault(result, mod);
      return result;
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.req = exports.json = exports.toBuffer = void 0;
    var http2 = __importStar(__require("http"));
    var https = __importStar(__require("https"));
    async function toBuffer(stream) {
      let length = 0;
      const chunks = [];
      for await (const chunk of stream) {
        length += chunk.length;
        chunks.push(chunk);
      }
      return Buffer.concat(chunks, length);
    }
    exports.toBuffer = toBuffer;
    async function json(stream) {
      const buf = await toBuffer(stream);
      const str = buf.toString("utf8");
      try {
        return JSON.parse(str);
      } catch (_err) {
        const err = _err;
        err.message += ` (input: ${str})`;
        throw err;
      }
    }
    exports.json = json;
    function req(url, opts = {}) {
      const href = typeof url === "string" ? url : url.href;
      const req2 = (href.startsWith("https:") ? https : http2).request(url, opts);
      const promise = new Promise((resolve, reject) => {
        req2.once("response", resolve).once("error", reject).end();
      });
      req2.then = promise.then.bind(promise);
      return req2;
    }
    exports.req = req;
  }
});

// ../../node_modules/agent-base/dist/index.js
var require_dist = __commonJS({
  "../../node_modules/agent-base/dist/index.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __setModuleDefault = exports && exports.__setModuleDefault || (Object.create ? (function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    }) : function(o, v) {
      o["default"] = v;
    });
    var __importStar = exports && exports.__importStar || function(mod) {
      if (mod && mod.__esModule) return mod;
      var result = {};
      if (mod != null) {
        for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
      }
      __setModuleDefault(result, mod);
      return result;
    };
    var __exportStar = exports && exports.__exportStar || function(m, exports2) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p)) __createBinding(exports2, m, p);
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Agent = void 0;
    var net2 = __importStar(__require("net"));
    var http2 = __importStar(__require("http"));
    var https_1 = __require("https");
    __exportStar(require_helpers(), exports);
    var INTERNAL = Symbol("AgentBaseInternalState");
    var Agent = class extends http2.Agent {
      constructor(opts) {
        super(opts);
        this[INTERNAL] = {};
      }
      /**
       * Determine whether this is an `http` or `https` request.
       */
      isSecureEndpoint(options) {
        if (options) {
          if (typeof options.secureEndpoint === "boolean") {
            return options.secureEndpoint;
          }
          if (typeof options.protocol === "string") {
            return options.protocol === "https:";
          }
        }
        const { stack } = new Error();
        if (typeof stack !== "string")
          return false;
        return stack.split("\n").some((l) => l.indexOf("(https.js:") !== -1 || l.indexOf("node:https:") !== -1);
      }
      // In order to support async signatures in `connect()` and Node's native
      // connection pooling in `http.Agent`, the array of sockets for each origin
      // has to be updated synchronously. This is so the length of the array is
      // accurate when `addRequest()` is next called. We achieve this by creating a
      // fake socket and adding it to `sockets[origin]` and incrementing
      // `totalSocketCount`.
      incrementSockets(name) {
        if (this.maxSockets === Infinity && this.maxTotalSockets === Infinity) {
          return null;
        }
        if (!this.sockets[name]) {
          this.sockets[name] = [];
        }
        const fakeSocket = new net2.Socket({ writable: false });
        this.sockets[name].push(fakeSocket);
        this.totalSocketCount++;
        return fakeSocket;
      }
      decrementSockets(name, socket) {
        if (!this.sockets[name] || socket === null) {
          return;
        }
        const sockets = this.sockets[name];
        const index = sockets.indexOf(socket);
        if (index !== -1) {
          sockets.splice(index, 1);
          this.totalSocketCount--;
          if (sockets.length === 0) {
            delete this.sockets[name];
          }
        }
      }
      // In order to properly update the socket pool, we need to call `getName()` on
      // the core `https.Agent` if it is a secureEndpoint.
      getName(options) {
        const secureEndpoint = this.isSecureEndpoint(options);
        if (secureEndpoint) {
          return https_1.Agent.prototype.getName.call(this, options);
        }
        return super.getName(options);
      }
      createSocket(req, options, cb) {
        const connectOpts = {
          ...options,
          secureEndpoint: this.isSecureEndpoint(options)
        };
        const name = this.getName(connectOpts);
        const fakeSocket = this.incrementSockets(name);
        Promise.resolve().then(() => this.connect(req, connectOpts)).then((socket) => {
          this.decrementSockets(name, fakeSocket);
          if (socket instanceof http2.Agent) {
            try {
              return socket.addRequest(req, connectOpts);
            } catch (err) {
              return cb(err);
            }
          }
          this[INTERNAL].currentSocket = socket;
          super.createSocket(req, options, cb);
        }, (err) => {
          this.decrementSockets(name, fakeSocket);
          cb(err);
        });
      }
      createConnection() {
        const socket = this[INTERNAL].currentSocket;
        this[INTERNAL].currentSocket = void 0;
        if (!socket) {
          throw new Error("No socket was returned in the `connect()` function");
        }
        return socket;
      }
      get defaultPort() {
        return this[INTERNAL].defaultPort ?? (this.protocol === "https:" ? 443 : 80);
      }
      set defaultPort(v) {
        if (this[INTERNAL]) {
          this[INTERNAL].defaultPort = v;
        }
      }
      get protocol() {
        return this[INTERNAL].protocol ?? (this.isSecureEndpoint() ? "https:" : "http:");
      }
      set protocol(v) {
        if (this[INTERNAL]) {
          this[INTERNAL].protocol = v;
        }
      }
    };
    exports.Agent = Agent;
  }
});

// ../../node_modules/https-proxy-agent/dist/parse-proxy-response.js
var require_parse_proxy_response = __commonJS({
  "../../node_modules/https-proxy-agent/dist/parse-proxy-response.js"(exports) {
    "use strict";
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.parseProxyResponse = void 0;
    var debug_1 = __importDefault(require_src());
    var debug = (0, debug_1.default)("https-proxy-agent:parse-proxy-response");
    function parseProxyResponse(socket) {
      return new Promise((resolve, reject) => {
        let buffersLength = 0;
        const buffers = [];
        function read() {
          const b = socket.read();
          if (b)
            ondata(b);
          else
            socket.once("readable", read);
        }
        function cleanup() {
          socket.removeListener("end", onend);
          socket.removeListener("error", onerror);
          socket.removeListener("readable", read);
        }
        function onend() {
          cleanup();
          debug("onend");
          reject(new Error("Proxy connection ended before receiving CONNECT response"));
        }
        function onerror(err) {
          cleanup();
          debug("onerror %o", err);
          reject(err);
        }
        function ondata(b) {
          buffers.push(b);
          buffersLength += b.length;
          const buffered = Buffer.concat(buffers, buffersLength);
          const endOfHeaders = buffered.indexOf("\r\n\r\n");
          if (endOfHeaders === -1) {
            debug("have not received end of HTTP headers yet...");
            read();
            return;
          }
          const headerParts = buffered.slice(0, endOfHeaders).toString("ascii").split("\r\n");
          const firstLine = headerParts.shift();
          if (!firstLine) {
            socket.destroy();
            return reject(new Error("No header received from proxy CONNECT response"));
          }
          const firstLineParts = firstLine.split(" ");
          const statusCode = +firstLineParts[1];
          const statusText = firstLineParts.slice(2).join(" ");
          const headers = {};
          for (const header2 of headerParts) {
            if (!header2)
              continue;
            const firstColon = header2.indexOf(":");
            if (firstColon === -1) {
              socket.destroy();
              return reject(new Error(`Invalid header from proxy CONNECT response: "${header2}"`));
            }
            const key = header2.slice(0, firstColon).toLowerCase();
            const value = header2.slice(firstColon + 1).trimStart();
            const current = headers[key];
            if (typeof current === "string") {
              headers[key] = [current, value];
            } else if (Array.isArray(current)) {
              current.push(value);
            } else {
              headers[key] = value;
            }
          }
          debug("got proxy server response: %o %o", firstLine, headers);
          cleanup();
          resolve({
            connect: {
              statusCode,
              statusText,
              headers
            },
            buffered
          });
        }
        socket.on("error", onerror);
        socket.on("end", onend);
        read();
      });
    }
    exports.parseProxyResponse = parseProxyResponse;
  }
});

// ../../node_modules/https-proxy-agent/dist/index.js
var require_dist2 = __commonJS({
  "../../node_modules/https-proxy-agent/dist/index.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __setModuleDefault = exports && exports.__setModuleDefault || (Object.create ? (function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    }) : function(o, v) {
      o["default"] = v;
    });
    var __importStar = exports && exports.__importStar || function(mod) {
      if (mod && mod.__esModule) return mod;
      var result = {};
      if (mod != null) {
        for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
      }
      __setModuleDefault(result, mod);
      return result;
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.HttpsProxyAgent = void 0;
    var net2 = __importStar(__require("net"));
    var tls = __importStar(__require("tls"));
    var assert_1 = __importDefault(__require("assert"));
    var debug_1 = __importDefault(require_src());
    var agent_base_1 = require_dist();
    var url_1 = __require("url");
    var parse_proxy_response_1 = require_parse_proxy_response();
    var debug = (0, debug_1.default)("https-proxy-agent");
    var setServernameFromNonIpHost = (options) => {
      if (options.servername === void 0 && options.host && !net2.isIP(options.host)) {
        return {
          ...options,
          servername: options.host
        };
      }
      return options;
    };
    var HttpsProxyAgent = class extends agent_base_1.Agent {
      constructor(proxy, opts) {
        super(opts);
        this.options = { path: void 0 };
        this.proxy = typeof proxy === "string" ? new url_1.URL(proxy) : proxy;
        this.proxyHeaders = opts?.headers ?? {};
        debug("Creating new HttpsProxyAgent instance: %o", this.proxy.href);
        const host = (this.proxy.hostname || this.proxy.host).replace(/^\[|\]$/g, "");
        const port = this.proxy.port ? parseInt(this.proxy.port, 10) : this.proxy.protocol === "https:" ? 443 : 80;
        this.connectOpts = {
          // Attempt to negotiate http/1.1 for proxy servers that support http/2
          ALPNProtocols: ["http/1.1"],
          ...opts ? omit(opts, "headers") : null,
          host,
          port
        };
      }
      /**
       * Called when the node-core HTTP client library is creating a
       * new HTTP request.
       */
      async connect(req, opts) {
        const { proxy } = this;
        if (!opts.host) {
          throw new TypeError('No "host" provided');
        }
        let socket;
        if (proxy.protocol === "https:") {
          debug("Creating `tls.Socket`: %o", this.connectOpts);
          socket = tls.connect(setServernameFromNonIpHost(this.connectOpts));
        } else {
          debug("Creating `net.Socket`: %o", this.connectOpts);
          socket = net2.connect(this.connectOpts);
        }
        const headers = typeof this.proxyHeaders === "function" ? this.proxyHeaders() : { ...this.proxyHeaders };
        const host = net2.isIPv6(opts.host) ? `[${opts.host}]` : opts.host;
        let payload = `CONNECT ${host}:${opts.port} HTTP/1.1\r
`;
        if (proxy.username || proxy.password) {
          const auth = `${decodeURIComponent(proxy.username)}:${decodeURIComponent(proxy.password)}`;
          headers["Proxy-Authorization"] = `Basic ${Buffer.from(auth).toString("base64")}`;
        }
        headers.Host = `${host}:${opts.port}`;
        if (!headers["Proxy-Connection"]) {
          headers["Proxy-Connection"] = this.keepAlive ? "Keep-Alive" : "close";
        }
        for (const name of Object.keys(headers)) {
          payload += `${name}: ${headers[name]}\r
`;
        }
        const proxyResponsePromise = (0, parse_proxy_response_1.parseProxyResponse)(socket);
        socket.write(`${payload}\r
`);
        const { connect: connect2, buffered } = await proxyResponsePromise;
        req.emit("proxyConnect", connect2);
        this.emit("proxyConnect", connect2, req);
        if (connect2.statusCode === 200) {
          req.once("socket", resume);
          if (opts.secureEndpoint) {
            debug("Upgrading socket connection to TLS");
            return tls.connect({
              ...omit(setServernameFromNonIpHost(opts), "host", "path", "port"),
              socket
            });
          }
          return socket;
        }
        socket.destroy();
        const fakeSocket = new net2.Socket({ writable: false });
        fakeSocket.readable = true;
        req.once("socket", (s) => {
          debug("Replaying proxy buffer for failed request");
          (0, assert_1.default)(s.listenerCount("data") > 0);
          s.push(buffered);
          s.push(null);
        });
        return fakeSocket;
      }
    };
    HttpsProxyAgent.protocols = ["http", "https"];
    exports.HttpsProxyAgent = HttpsProxyAgent;
    function resume(socket) {
      socket.resume();
    }
    function omit(obj, ...keys) {
      const ret = {};
      let key;
      for (key in obj) {
        if (!keys.includes(key)) {
          ret[key] = obj[key];
        }
      }
      return ret;
    }
  }
});

// ../../node_modules/web-push/src/web-push-lib.js
var require_web_push_lib = __commonJS({
  "../../node_modules/web-push/src/web-push-lib.js"(exports, module) {
    "use strict";
    var url = __require("url");
    var https = __require("https");
    var WebPushError = require_web_push_error();
    var vapidHelper = require_vapid_helper();
    var encryptionHelper = require_encryption_helper();
    var webPushConstants = require_web_push_constants();
    var urlBase64Helper = require_urlsafe_base64_helper();
    var DEFAULT_TTL = 2419200;
    var gcmAPIKey = "";
    var vapidDetails;
    function WebPushLib() {
    }
    WebPushLib.prototype.setGCMAPIKey = function(apiKey) {
      if (apiKey === null) {
        gcmAPIKey = null;
        return;
      }
      if (typeof apiKey === "undefined" || typeof apiKey !== "string" || apiKey.length === 0) {
        throw new Error("The GCM API Key should be a non-empty string or null.");
      }
      gcmAPIKey = apiKey;
    };
    WebPushLib.prototype.setVapidDetails = function(subject, publicKey, privateKey) {
      if (arguments.length === 1 && arguments[0] === null) {
        vapidDetails = null;
        return;
      }
      vapidHelper.validateSubject(subject);
      vapidHelper.validatePublicKey(publicKey);
      vapidHelper.validatePrivateKey(privateKey);
      vapidDetails = {
        subject,
        publicKey,
        privateKey
      };
    };
    WebPushLib.prototype.generateRequestDetails = function(subscription, payload, options) {
      if (!subscription || !subscription.endpoint) {
        throw new Error("You must pass in a subscription with at least an endpoint.");
      }
      if (typeof subscription.endpoint !== "string" || subscription.endpoint.length === 0) {
        throw new Error("The subscription endpoint must be a string with a valid URL.");
      }
      if (payload) {
        if (typeof subscription !== "object" || !subscription.keys || !subscription.keys.p256dh || !subscription.keys.auth) {
          throw new Error("To send a message with a payload, the subscription must have 'auth' and 'p256dh' keys.");
        }
      }
      let currentGCMAPIKey = gcmAPIKey;
      let currentVapidDetails = vapidDetails;
      let timeToLive = DEFAULT_TTL;
      let extraHeaders = {};
      let contentEncoding = webPushConstants.supportedContentEncodings.AES_128_GCM;
      let urgency = webPushConstants.supportedUrgency.NORMAL;
      let topic;
      let proxy;
      let agent;
      let timeout;
      if (options) {
        const validOptionKeys = [
          "headers",
          "gcmAPIKey",
          "vapidDetails",
          "TTL",
          "contentEncoding",
          "urgency",
          "topic",
          "proxy",
          "agent",
          "timeout"
        ];
        const optionKeys = Object.keys(options);
        for (let i = 0; i < optionKeys.length; i += 1) {
          const optionKey = optionKeys[i];
          if (!validOptionKeys.includes(optionKey)) {
            throw new Error("'" + optionKey + "' is an invalid option. The valid options are ['" + validOptionKeys.join("', '") + "'].");
          }
        }
        if (options.headers) {
          extraHeaders = options.headers;
          let duplicates = Object.keys(extraHeaders).filter(function(header2) {
            return typeof options[header2] !== "undefined";
          });
          if (duplicates.length > 0) {
            throw new Error("Duplicated headers defined [" + duplicates.join(",") + "]. Please either define the header in thetop level options OR in the 'headers' key.");
          }
        }
        if (options.gcmAPIKey) {
          currentGCMAPIKey = options.gcmAPIKey;
        }
        if (options.vapidDetails !== void 0) {
          currentVapidDetails = options.vapidDetails;
        }
        if (options.TTL !== void 0) {
          timeToLive = Number(options.TTL);
          if (timeToLive < 0) {
            throw new Error("TTL should be a number and should be at least 0");
          }
        }
        if (options.contentEncoding) {
          if (options.contentEncoding === webPushConstants.supportedContentEncodings.AES_128_GCM || options.contentEncoding === webPushConstants.supportedContentEncodings.AES_GCM) {
            contentEncoding = options.contentEncoding;
          } else {
            throw new Error("Unsupported content encoding specified.");
          }
        }
        if (options.urgency) {
          if (options.urgency === webPushConstants.supportedUrgency.VERY_LOW || options.urgency === webPushConstants.supportedUrgency.LOW || options.urgency === webPushConstants.supportedUrgency.NORMAL || options.urgency === webPushConstants.supportedUrgency.HIGH) {
            urgency = options.urgency;
          } else {
            throw new Error("Unsupported urgency specified.");
          }
        }
        if (options.topic) {
          if (!urlBase64Helper.validate(options.topic)) {
            throw new Error("Unsupported characters set use the URL or filename-safe Base64 characters set");
          }
          if (options.topic.length > 32) {
            throw new Error("use maximum of 32 characters from the URL or filename-safe Base64 characters set");
          }
          topic = options.topic;
        }
        if (options.proxy) {
          if (typeof options.proxy === "string" || typeof options.proxy.host === "string") {
            proxy = options.proxy;
          } else {
            console.warn("Attempt to use proxy option, but invalid type it should be a string or proxy options object.");
          }
        }
        if (options.agent) {
          if (options.agent instanceof https.Agent) {
            if (proxy) {
              console.warn("Agent option will be ignored because proxy option is defined.");
            }
            agent = options.agent;
          } else {
            console.warn("Wrong type for the agent option, it should be an instance of https.Agent.");
          }
        }
        if (typeof options.timeout === "number") {
          timeout = options.timeout;
        }
      }
      if (typeof timeToLive === "undefined") {
        timeToLive = DEFAULT_TTL;
      }
      const requestDetails = {
        method: "POST",
        headers: {
          TTL: timeToLive
        }
      };
      Object.keys(extraHeaders).forEach(function(header2) {
        requestDetails.headers[header2] = extraHeaders[header2];
      });
      let requestPayload = null;
      if (payload) {
        const encrypted = encryptionHelper.encrypt(subscription.keys.p256dh, subscription.keys.auth, payload, contentEncoding);
        requestDetails.headers["Content-Length"] = encrypted.cipherText.length;
        requestDetails.headers["Content-Type"] = "application/octet-stream";
        if (contentEncoding === webPushConstants.supportedContentEncodings.AES_128_GCM) {
          requestDetails.headers["Content-Encoding"] = webPushConstants.supportedContentEncodings.AES_128_GCM;
        } else if (contentEncoding === webPushConstants.supportedContentEncodings.AES_GCM) {
          requestDetails.headers["Content-Encoding"] = webPushConstants.supportedContentEncodings.AES_GCM;
          requestDetails.headers.Encryption = "salt=" + encrypted.salt;
          requestDetails.headers["Crypto-Key"] = "dh=" + encrypted.localPublicKey.toString("base64url");
        }
        requestPayload = encrypted.cipherText;
      } else {
        requestDetails.headers["Content-Length"] = 0;
      }
      const isGCM = subscription.endpoint.startsWith("https://android.googleapis.com/gcm/send");
      const isFCM = subscription.endpoint.startsWith("https://fcm.googleapis.com/fcm/send");
      if (isGCM) {
        if (!currentGCMAPIKey) {
          console.warn("Attempt to send push notification to GCM endpoint, but no GCM key is defined. Please use setGCMApiKey() or add 'gcmAPIKey' as an option.");
        } else {
          requestDetails.headers.Authorization = "key=" + currentGCMAPIKey;
        }
      } else if (currentVapidDetails) {
        const parsedUrl = url.parse(subscription.endpoint);
        const audience = parsedUrl.protocol + "//" + parsedUrl.host;
        const vapidHeaders = vapidHelper.getVapidHeaders(
          audience,
          currentVapidDetails.subject,
          currentVapidDetails.publicKey,
          currentVapidDetails.privateKey,
          contentEncoding
        );
        requestDetails.headers.Authorization = vapidHeaders.Authorization;
        if (contentEncoding === webPushConstants.supportedContentEncodings.AES_GCM) {
          if (requestDetails.headers["Crypto-Key"]) {
            requestDetails.headers["Crypto-Key"] += ";" + vapidHeaders["Crypto-Key"];
          } else {
            requestDetails.headers["Crypto-Key"] = vapidHeaders["Crypto-Key"];
          }
        }
      } else if (isFCM && currentGCMAPIKey) {
        requestDetails.headers.Authorization = "key=" + currentGCMAPIKey;
      }
      requestDetails.headers.Urgency = urgency;
      if (topic) {
        requestDetails.headers.Topic = topic;
      }
      requestDetails.body = requestPayload;
      requestDetails.endpoint = subscription.endpoint;
      if (proxy) {
        requestDetails.proxy = proxy;
      }
      if (agent) {
        requestDetails.agent = agent;
      }
      if (timeout) {
        requestDetails.timeout = timeout;
      }
      return requestDetails;
    };
    WebPushLib.prototype.sendNotification = function(subscription, payload, options) {
      let requestDetails;
      try {
        requestDetails = this.generateRequestDetails(subscription, payload, options);
      } catch (err) {
        return Promise.reject(err);
      }
      return new Promise(function(resolve, reject) {
        const httpsOptions = {};
        const urlParts = url.parse(requestDetails.endpoint);
        httpsOptions.hostname = urlParts.hostname;
        httpsOptions.port = urlParts.port;
        httpsOptions.path = urlParts.path;
        httpsOptions.headers = requestDetails.headers;
        httpsOptions.method = requestDetails.method;
        if (requestDetails.timeout) {
          httpsOptions.timeout = requestDetails.timeout;
        }
        if (requestDetails.agent) {
          httpsOptions.agent = requestDetails.agent;
        }
        if (requestDetails.proxy) {
          const { HttpsProxyAgent } = require_dist2();
          httpsOptions.agent = new HttpsProxyAgent(requestDetails.proxy);
        }
        const pushRequest = https.request(httpsOptions, function(pushResponse) {
          let responseText = "";
          pushResponse.on("data", function(chunk) {
            responseText += chunk;
          });
          pushResponse.on("end", function() {
            if (pushResponse.statusCode < 200 || pushResponse.statusCode > 299) {
              reject(new WebPushError(
                "Received unexpected response code",
                pushResponse.statusCode,
                pushResponse.headers,
                responseText,
                requestDetails.endpoint
              ));
            } else {
              resolve({
                statusCode: pushResponse.statusCode,
                body: responseText,
                headers: pushResponse.headers
              });
            }
          });
        });
        if (requestDetails.timeout) {
          pushRequest.on("timeout", function() {
            pushRequest.destroy(new Error("Socket timeout"));
          });
        }
        pushRequest.on("error", function(e) {
          reject(e);
        });
        if (requestDetails.body) {
          pushRequest.write(requestDetails.body);
        }
        pushRequest.end();
      });
    };
    module.exports = WebPushLib;
  }
});

// ../../node_modules/web-push/src/index.js
var require_src2 = __commonJS({
  "../../node_modules/web-push/src/index.js"(exports, module) {
    "use strict";
    var vapidHelper = require_vapid_helper();
    var encryptionHelper = require_encryption_helper();
    var WebPushLib = require_web_push_lib();
    var WebPushError = require_web_push_error();
    var WebPushConstants = require_web_push_constants();
    var webPush = new WebPushLib();
    module.exports = {
      WebPushError,
      supportedContentEncodings: WebPushConstants.supportedContentEncodings,
      encrypt: encryptionHelper.encrypt,
      getVapidHeaders: vapidHelper.getVapidHeaders,
      generateVAPIDKeys: vapidHelper.generateVAPIDKeys,
      setGCMAPIKey: webPush.setGCMAPIKey,
      setVapidDetails: webPush.setVapidDetails,
      generateRequestDetails: webPush.generateRequestDetails,
      sendNotification: webPush.sendNotification.bind(webPush)
    };
  }
});

// src/index.ts
import { Plugin } from "@opencode/plugin";
import { promises as fs2 } from "node:fs";
import os2 from "node:os";
import path3 from "node:path";

// src/rpc.ts
import { Rpc } from "@opencode/plugin/rpc";
var deliverable = {
  type: "object",
  properties: {
    id: { type: "string" },
    path: { type: "string" },
    directory: { type: "string" },
    name: { type: "string" },
    kind: { type: "string" },
    origin: { type: "string", enum: ["agent", "auto"] },
    title: { type: "string" },
    note: { type: "string" },
    sessionID: { type: "string" },
    sessionTitle: { type: "string" },
    size: { type: "number" },
    mtime: { type: "number" },
    createdAt: { type: "number" },
    updatedAt: { type: "number" },
    sharedAt: { type: "number" }
  },
  required: ["id", "path", "directory", "name", "kind", "origin", "createdAt", "updatedAt"],
  additionalProperties: false
};
var change = {
  type: "object",
  properties: {
    id: { type: "string" },
    path: { type: "string" },
    directory: { type: "string" },
    name: { type: "string" },
    kind: { type: "string" },
    sessionID: { type: "string" },
    origin: { type: "string", enum: ["auto", "agent"] },
    at: { type: "number" }
  },
  required: ["id", "path", "directory", "name", "kind", "sessionID", "origin", "at"],
  additionalProperties: false
};
var emptyInput = { type: "object", properties: {}, additionalProperties: false };
var listOutput = (item) => ({
  type: "object",
  properties: { items: { type: "array", items: item } },
  required: ["items"],
  additionalProperties: false
});
var PocketRpc = Rpc.define({
  id: "pocket",
  methods: {
    info: {
      input: emptyInput,
      output: {
        type: "object",
        properties: {
          version: { type: "string" },
          appUrl: { type: "string" },
          webPush: { type: "boolean" },
          nativePush: { type: "boolean" },
          vapidPublicKey: { type: "string" },
          subscriptions: { type: "number" },
          lanAddresses: { type: "array", items: { type: "string" } }
        },
        required: ["version", "webPush", "nativePush", "subscriptions"],
        additionalProperties: false
      }
    },
    upload: {
      input: {
        type: "object",
        properties: {
          directory: { type: "string" },
          path: { type: "string" },
          data: { type: "string" },
          overwrite: { type: "boolean" }
        },
        required: ["directory", "path", "data"],
        additionalProperties: false
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          path: { type: "string" },
          size: { type: "number" },
          error: { type: "string" }
        },
        required: ["ok"],
        additionalProperties: false
      }
    },
    mkdir: {
      input: {
        type: "object",
        properties: {
          directory: { type: "string" },
          path: { type: "string" }
        },
        required: ["directory", "path"],
        additionalProperties: false
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          path: { type: "string" },
          error: { type: "string" }
        },
        required: ["ok"],
        additionalProperties: false
      }
    },
    preview: {
      input: {
        type: "object",
        properties: { sessionID: { type: "string" } },
        required: ["sessionID"],
        additionalProperties: false
      },
      output: {
        type: "object",
        properties: {
          url: { type: "string" },
          title: { type: "string" }
        },
        additionalProperties: false
      }
    },
    setPreview: {
      input: {
        type: "object",
        properties: {
          sessionID: { type: "string" },
          url: { type: "string" },
          title: { type: "string" }
        },
        required: ["sessionID", "url"],
        additionalProperties: false
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          url: { type: "string" },
          title: { type: "string" }
        },
        required: ["ok"],
        additionalProperties: false
      }
    },
    clearPreview: {
      input: {
        type: "object",
        properties: { sessionID: { type: "string" } },
        required: ["sessionID"],
        additionalProperties: false
      },
      output: {
        type: "object",
        properties: { ok: { type: "boolean" } },
        required: ["ok"],
        additionalProperties: false
      }
    },
    deliverables: {
      input: emptyInput,
      output: listOutput(deliverable)
    },
    changes: {
      input: {
        type: "object",
        properties: { sessionID: { type: "string" } },
        additionalProperties: false
      },
      output: listOutput(change)
    },
    share: {
      input: {
        type: "object",
        properties: {
          paths: { type: "array", items: { type: "string" }, minItems: 1 },
          title: { type: "string" },
          note: { type: "string" },
          sessionID: { type: "string" }
        },
        required: ["paths"],
        additionalProperties: false
      },
      output: {
        type: "object",
        properties: {
          items: { type: "array", items: deliverable },
          urls: { type: "array", items: { type: "string" } }
        },
        required: ["items", "urls"],
        additionalProperties: false
      }
    },
    remove: {
      input: {
        type: "object",
        properties: { id: { type: "string" } },
        required: ["id"],
        additionalProperties: false
      },
      output: {
        type: "object",
        properties: { ok: { type: "boolean" } },
        required: ["ok"],
        additionalProperties: false
      }
    },
    clearChanges: {
      input: {
        type: "object",
        properties: { sessionID: { type: "string" } },
        additionalProperties: false
      },
      output: {
        type: "object",
        properties: { ok: { type: "boolean" } },
        required: ["ok"],
        additionalProperties: false
      }
    },
    subscribe: {
      input: {
        type: "object",
        properties: {
          endpoint: { type: "string" },
          keys: {
            type: "object",
            properties: {
              p256dh: { type: "string" },
              auth: { type: "string" }
            },
            required: ["p256dh", "auth"],
            additionalProperties: false
          },
          expirationTime: { type: "number" },
          userAgent: { type: "string" }
        },
        required: ["endpoint", "keys"],
        additionalProperties: false
      },
      output: {
        type: "object",
        properties: { ok: { type: "boolean" }, count: { type: "number" } },
        required: ["ok", "count"],
        additionalProperties: false
      }
    },
    unsubscribe: {
      input: {
        type: "object",
        properties: { endpoint: { type: "string" } },
        required: ["endpoint"],
        additionalProperties: false
      },
      output: {
        type: "object",
        properties: { ok: { type: "boolean" }, count: { type: "number" } },
        required: ["ok", "count"],
        additionalProperties: false
      }
    },
    testNotification: {
      input: {
        type: "object",
        properties: {
          title: { type: "string" },
          body: { type: "string" }
        },
        additionalProperties: false
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          webSent: { type: "number" },
          webFailed: { type: "number" },
          native: { type: "boolean" },
          errors: { type: "array", items: { type: "string" } }
        },
        required: ["ok", "webSent", "webFailed", "native"],
        additionalProperties: false
      }
    }
  },
  events: {
    updated: {
      schema: {
        type: "object",
        properties: { reason: { type: "string" } },
        required: ["reason"],
        additionalProperties: false
      }
    }
  }
});

// src/store.ts
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
function stateDir() {
  return process.env.OPENCODE_POCKET_HOME || path.join(os.homedir(), ".opencode-pocket");
}
function stateFile() {
  return path.join(stateDir(), "state.json");
}
function emptyState() {
  return { version: 1, deliverables: {}, changes: [], subscriptions: [] };
}
function normalize(raw) {
  const s = raw ?? {};
  const previews = {};
  if (s.previews && typeof s.previews === "object") {
    for (const [sessionID, entry] of Object.entries(s.previews)) {
      if (entry && typeof entry.url === "string" && entry.url) {
        previews[sessionID] = {
          url: entry.url,
          title: typeof entry.title === "string" && entry.title ? entry.title : void 0,
          at: typeof entry.at === "number" ? entry.at : 0
        };
      }
    }
  }
  return {
    version: 1,
    deliverables: s.deliverables && typeof s.deliverables === "object" ? s.deliverables : {},
    changes: Array.isArray(s.changes) ? s.changes : [],
    subscriptions: Array.isArray(s.subscriptions) ? s.subscriptions : [],
    vapid: s.vapid && typeof s.vapid.publicKey === "string" && typeof s.vapid.privateKey === "string" ? s.vapid : void 0,
    previews
  };
}
async function readState() {
  try {
    const text = await fs.readFile(stateFile(), "utf8");
    return normalize(JSON.parse(text));
  } catch {
    return emptyState();
  }
}
async function writeState(state) {
  const dir = stateDir();
  await fs.mkdir(dir, { recursive: true });
  const tmp = path.join(dir, `state.${process.pid}.${Date.now()}.tmp`);
  await fs.writeFile(tmp, JSON.stringify(state, null, 2), "utf8");
  await fs.rename(tmp, stateFile());
}
var queue = Promise.resolve();
function mutateState(fn) {
  const run = async () => {
    const state = await readState();
    const result = await fn(state);
    await writeState(state);
    return result;
  };
  const next = queue.then(run, run);
  queue = next.then(
    () => void 0,
    () => void 0
  );
  return next;
}
function trimState(state, maxDeliverables, maxChanges) {
  const deliverables = Object.values(state.deliverables);
  if (deliverables.length > maxDeliverables) {
    deliverables.sort((a, b) => a.updatedAt - b.updatedAt).slice(0, deliverables.length - maxDeliverables).forEach((d) => delete state.deliverables[d.id]);
  }
  if (state.changes.length > maxChanges) {
    state.changes = state.changes.slice(state.changes.length - maxChanges);
  }
  const previews = Object.entries(state.previews ?? {});
  if (previews.length > 120) {
    previews.sort((a, b) => a[1].at - b[1].at).slice(0, previews.length - 120).forEach(([sessionID]) => delete state.previews[sessionID]);
  }
}

// src/push.ts
var import_web_push = __toESM(require_src2(), 1);
var VAPID_SUBJECT = "mailto:opencode-pocket@users.noreply.github.com";
function generateVapid() {
  const keys = import_web_push.default.generateVAPIDKeys();
  return { publicKey: keys.publicKey, privateKey: keys.privateKey };
}
async function sendWebPush(state, payload) {
  const result = { sent: 0, failed: 0, gone: [], errors: [] };
  if (!state.vapid || state.subscriptions.length === 0) return result;
  try {
    import_web_push.default.setVapidDetails(VAPID_SUBJECT, state.vapid.publicKey, state.vapid.privateKey);
  } catch (error) {
    result.errors.push(String(error));
    return result;
  }
  const body = JSON.stringify(payload);
  for (const sub of state.subscriptions) {
    try {
      await import_web_push.default.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: sub.keys,
          expirationTime: sub.expirationTime ?? null
        },
        body,
        { TTL: 60 * 60 * 24, urgency: "normal" }
      );
      result.sent++;
    } catch (error) {
      result.failed++;
      const status = error?.statusCode;
      if (status === 404 || status === 410) {
        result.gone.push(sub.endpoint);
      } else {
        result.errors.push(`${status ?? "error"}: ${String(error?.body ?? error?.message ?? error)}`.slice(0, 240));
      }
    }
  }
  return result;
}

// src/preview.ts
import crypto2 from "node:crypto";
import http from "node:http";
import net from "node:net";

// ../../node_modules/@opentunnel/client/dist/promise/client.js
import { Effect as Effect5, Exit, ManagedRuntime, Scope, Stream as Stream2 } from "effect";

// ../../node_modules/@opentunnel/client/dist/effect/client.js
import { Cause, Effect as Effect3, Layer as Layer2, Queue, Context as Context3, Stream } from "effect";
import { HttpClientError as HttpClientError2 } from "effect/http";

// ../../node_modules/@opentunnel/protocol/dist/api-retry.js
var api_retry_exports = {};
__export(api_retry_exports, {
  ApiRetry: () => api_retry_exports,
  RETRIES: () => RETRIES,
  RETRY_BASE_MS: () => RETRY_BASE_MS,
  RETRY_MAX_MS: () => RETRY_MAX_MS,
  cloudflareReason: () => cloudflareReason,
  retryDelayMs: () => retryDelayMs,
  retryableStatus: () => retryableStatus,
  statusMessage: () => statusMessage
});
var RETRY_BASE_MS = 250;
var RETRY_MAX_MS = 8e3;
var RETRIES = 6;
var retryableStatus = (status, repeat) => repeat === "idempotent" ? status === 429 || status >= 500 && status <= 599 : (
  // Rate limited, the API's own "unavailable", or Cloudflare could not reach the server at all.
  [429, 503, 521, 522, 523, 525].includes(status)
);
var retryDelayMs = (attempt2, retryAfter) => {
  const seconds = retryAfter?.trim();
  if (seconds && /^\d+$/.test(seconds)) {
    const delay2 = Math.min(Number(seconds) * 1e3, RETRY_MAX_MS);
    return [delay2, delay2];
  }
  const delay = Math.min(RETRY_BASE_MS * 2 ** Math.min(attempt2, 16), RETRY_MAX_MS);
  return [delay / 2, delay];
};
var CLOUDFLARE_REASONS = {
  520: "the server returned an unknown error",
  521: "the server refused the connection",
  522: "the connection to the server timed out",
  523: "the server is unreachable",
  524: "the server did not answer in time",
  525: "the SSL handshake with the server failed",
  526: "the server's certificate is invalid",
  527: "the connection to the server failed"
};
var cloudflareReason = (status) => CLOUDFLARE_REASONS[status];
var statusMessage = (status, body) => {
  const reason = cloudflareReason(status);
  if (reason)
    return `Cloudflare ${status}: ${reason}`;
  const trimmed = body.trim();
  return trimmed ? Array.from(trimmed).slice(0, 200).join("") : `HTTP ${status}`;
};

// ../../node_modules/@opentunnel/protocol/dist/csr.js
var csr_exports = {};
__export(csr_exports, {
  CSR: () => csr_exports,
  Hostname: () => Hostname,
  Raw: () => Raw
});
import { Schema } from "effect";
var Raw = Schema.String.pipe(Schema.brand("CSR.Raw"));
var Hostname = Schema.String.pipe(Schema.brand("Hostname"));

// ../../node_modules/@opentunnel/protocol/dist/tunnel.js
var tunnel_exports = {};
__export(tunnel_exports, {
  CertificateNotReadyError: () => CertificateNotReadyError,
  ID: () => ID2,
  Info: () => Info2,
  InvalidHostnameError: () => InvalidHostnameError,
  NoCertificateError: () => NoCertificateError,
  NotFoundError: () => NotFoundError,
  State: () => State2,
  Token: () => Token2,
  Tunnel: () => tunnel_exports
});
import { Schema as Schema4 } from "effect";

// ../../node_modules/@opentunnel/protocol/dist/certificate.js
var certificate_exports = {};
__export(certificate_exports, {
  Certificate: () => certificate_exports,
  ID: () => ID,
  Info: () => Info,
  State: () => State,
  StateChallenge: () => StateChallenge,
  StateFailed: () => StateFailed,
  StateIssuing: () => StateIssuing,
  StateReady: () => StateReady,
  Token: () => Token
});
import { Schema as Schema3 } from "effect";

// ../../node_modules/@opentunnel/protocol/dist/newtype.js
import { Schema as Schema2 } from "effect";
function Newtype() {
  return (tag, schema) => {
    class Base {
      static makeUnsafe(value) {
        return value;
      }
    }
    Object.setPrototypeOf(Base, schema);
    return Base;
  };
}

// ../../node_modules/@opentunnel/protocol/dist/certificate.js
var ID = class extends Newtype()("CertificateID", Schema3.String) {
};
var Token = Schema3.String.pipe(Schema3.brand("ChallengeToken"));
var StateChallenge = class extends Schema3.Class("Certificate/StateChallenge")({
  type: Schema3.Literal("challenge"),
  token: Schema3.String,
  key: Schema3.String
}) {
};
var StateIssuing = class extends Schema3.Class("Certificate/StateIssuing")({
  type: Schema3.Literal("issuing")
}) {
};
var StateReady = class extends Schema3.Class("Certificate/StateReady")({
  type: Schema3.Literal("ready"),
  certificate: Schema3.String,
  chain: Schema3.String,
  expiry: Schema3.String
}) {
};
var StateFailed = class extends Schema3.Class("Certificate/StateFailed")({
  type: Schema3.Literal("failed"),
  reason: Schema3.String
}) {
};
var State = Schema3.Union([StateChallenge, StateIssuing, StateReady, StateFailed]);
var Info = class extends Schema3.Class("Certificate")({
  id: ID,
  state: State
}) {
};

// ../../node_modules/@opentunnel/protocol/dist/tunnel.js
var ID2 = class extends Newtype()("TunnelID", Schema4.String) {
};
var Token2 = Schema4.String.pipe(Schema4.brand("TunnelToken"));
var NotFoundError = class extends Schema4.TaggedError()("NotFound", {
  tunnelID: ID2
}) {
};
var NoCertificateError = class extends Schema4.TaggedError()("NoCertificate", {
  tunnelID: ID2
}) {
};
var CertificateNotReadyError = class extends Schema4.TaggedError()("CertificateNotReady", { tunnelID: ID2, currentState: Schema4.String }) {
};
var InvalidHostnameError = class extends Schema4.TaggedError()("InvalidHostname", { provided: csr_exports.Hostname, expected: csr_exports.Hostname }) {
};
var State2 = Schema4.Literals(["offline", "online"]);
var Info2 = class extends Schema4.Class("Tunnel/Info")({
  id: ID2,
  hostname: csr_exports.Hostname,
  state: State2,
  certificateID: certificate_exports.ID.pipe(Schema4.optional)
}) {
};

// ../../node_modules/@opentunnel/client/dist/effect/api.js
import { Effect, Layer, Context as Context2 } from "effect";
import { FetchHttpClient, HttpClient, HttpClientError, HttpClientRequest } from "effect/http";

// ../../node_modules/@opentunnel/client/package.json
var package_default = {
  name: "@opentunnel/client",
  version: "0.7.0",
  description: "OpenTunnel SDK for Bun: expose local services through a blind TLS tunnel",
  license: "MIT",
  repository: {
    type: "git",
    url: "git+https://github.com/anomalyco/opentunnel.git",
    directory: "packages/client"
  },
  type: "module",
  files: [
    "dist"
  ],
  exports: {
    ".": {
      types: "./dist/promise/index.d.ts",
      default: "./dist/promise/index.js"
    },
    "./promise": {
      types: "./dist/promise/index.d.ts",
      default: "./dist/promise/index.js"
    },
    "./effect": {
      types: "./dist/effect/index.d.ts",
      default: "./dist/effect/index.js"
    }
  },
  publishConfig: {
    access: "public"
  },
  engines: {
    bun: ">=1.4.0",
    node: ">=22"
  },
  scripts: {
    build: "rm -rf dist && tsc -p tsconfig.build.json && tsc -p tsconfig.json --noEmit",
    test: "bun test && node --test test/node/proxy.mjs"
  },
  dependencies: {
    "@opentunnel/protocol": "0.7.0"
  },
  peerDependencies: {
    effect: "^4.0.0",
    undici: ">=7.0.0"
  },
  peerDependenciesMeta: {
    undici: {
      optional: true
    }
  },
  devDependencies: {
    "@peculiar/x509": "2.0.0",
    "@types/bun": "1.3.13",
    "@types/node": "25.5.0",
    "@typescript/native-preview": "7.0.0-dev.20260328.1",
    effect: "4.0.2",
    "reflect-metadata": "0.2.2",
    typescript: "6.0.2",
    undici: "8.12.3"
  }
};

// ../../node_modules/@opentunnel/client/dist/effect/api.js
import { HttpApiClient } from "effect/http-api";

// ../../node_modules/@opentunnel/protocol/dist/api/api.js
import { HttpApi, OpenApi as OpenApi2 } from "effect/http-api";

// ../../node_modules/@opentunnel/protocol/dist/api/tunnel.js
import { Schema as Schema6 } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema, OpenApi } from "effect/http-api";

// ../../node_modules/@opentunnel/protocol/dist/api/errors.js
import { Schema as Schema5 } from "effect";
var InvalidRequestError = class extends Schema5.TaggedError()("InvalidRequestError", { message: Schema5.String }, { httpApiStatus: 400 }) {
};
var UnauthorizedError = class extends Schema5.TaggedError()("UnauthorizedError", { message: Schema5.String }, { httpApiStatus: 401 }) {
};
var TunnelNotFoundError = class extends Schema5.TaggedError()("TunnelNotFoundError", { tunnelID: Schema5.String, message: Schema5.String }, { httpApiStatus: 404 }) {
};
var CertificateNotFoundError = class extends Schema5.TaggedError()("CertificateNotFoundError", { tunnelID: Schema5.String, message: Schema5.String }, { httpApiStatus: 404 }) {
};
var InvalidHostnameError2 = class extends Schema5.TaggedError()("InvalidHostnameError", { provided: Schema5.String, expected: Schema5.String, message: Schema5.String }, { httpApiStatus: 400 }) {
};
var HostnameUnavailableError = class extends Schema5.TaggedError()("HostnameUnavailableError", { name: Schema5.String, message: Schema5.String }, { httpApiStatus: 409 }) {
};
var CertificateInProgressError = class extends Schema5.TaggedError()("CertificateInProgressError", { tunnelID: Schema5.String, message: Schema5.String }, { httpApiStatus: 409 }) {
};
var ServiceUnavailableError = class extends Schema5.TaggedError()("ServiceUnavailableError", { message: Schema5.String }, { httpApiStatus: 503 }) {
};

// ../../node_modules/@opentunnel/protocol/dist/api/auth.js
import { Context } from "effect";
import { HttpApiMiddleware, HttpApiSecurity } from "effect/http-api";
var OpenTunnelAuthorizationToken = class extends Context.Service()("@opentunnel/protocol/OpenTunnelAuthorizationToken") {
};
var OpenTunnelAuthorization = class extends HttpApiMiddleware.Service()("@opentunnel/protocol/OpenTunnelAuthorization", {
  security: { bearer: HttpApiSecurity.bearer },
  error: UnauthorizedError
}) {
};

// ../../node_modules/@opentunnel/protocol/dist/api/tunnel.js
var CreateTunnelRequest = Schema6.Struct({
  /** No longer supported; the server rejects requests that set it. */
  name: Schema6.String.pipe(Schema6.optional)
});
var CreateTunnelResponse = Schema6.Struct({
  tunnel: tunnel_exports.Info,
  token: tunnel_exports.Token
}).pipe(HttpApiSchema.status(201));
var TunnelGroup = HttpApiGroup.make("tunnel").add(HttpApiEndpoint.post("tunnel.create", "/api/tunnel", {
  payload: CreateTunnelRequest,
  success: CreateTunnelResponse,
  error: [InvalidRequestError, HostnameUnavailableError, ServiceUnavailableError]
})).add(HttpApiEndpoint.get("tunnel.get", "/api/tunnel/:id", {
  params: Schema6.Struct({ id: tunnel_exports.ID }),
  success: tunnel_exports.Info,
  error: [TunnelNotFoundError, ServiceUnavailableError]
}).middleware(OpenTunnelAuthorization)).add(HttpApiEndpoint.post("tunnel.bindCertificate", "/api/tunnel/:id/certificate", {
  params: Schema6.Struct({ id: tunnel_exports.ID }),
  payload: Schema6.Struct({ csr: csr_exports.Raw }),
  success: certificate_exports.Info.pipe(HttpApiSchema.status(202)),
  error: [
    InvalidRequestError,
    InvalidHostnameError2,
    TunnelNotFoundError,
    CertificateInProgressError,
    ServiceUnavailableError
  ]
}).middleware(OpenTunnelAuthorization)).add(HttpApiEndpoint.get("tunnel.getCertificate", "/api/tunnel/:id/certificate", {
  params: Schema6.Struct({ id: tunnel_exports.ID }),
  success: certificate_exports.Info,
  error: [
    TunnelNotFoundError,
    CertificateNotFoundError,
    ServiceUnavailableError
  ]
}).middleware(OpenTunnelAuthorization)).add(HttpApiEndpoint.delete("tunnel.remove", "/api/tunnel/:id", {
  params: Schema6.Struct({ id: tunnel_exports.ID }),
  success: HttpApiSchema.NoContent,
  error: [TunnelNotFoundError, ServiceUnavailableError]
}).middleware(OpenTunnelAuthorization)).add(HttpApiEndpoint.get("tunnel.connect", "/api/tunnel/:id/connect", {
  params: Schema6.Struct({ id: tunnel_exports.ID }),
  success: Schema6.Boolean,
  error: [TunnelNotFoundError]
}).annotateMerge(OpenApi.annotations({
  summary: "Connect a bridge WebSocket",
  description: "This endpoint upgrades to the opentunnel WebSocket protocol."
}))).annotateMerge(OpenApi.annotations({ title: "tunnel" }));

// ../../node_modules/@opentunnel/protocol/dist/api/api.js
var Api = HttpApi.make("opentunnel").add(TunnelGroup).annotateMerge(OpenApi2.annotations({
  title: "OpenTunnel API",
  version: "0.1.0",
  description: "Create and manage blind TLS tunnels."
}));

// ../../node_modules/@opentunnel/client/dist/effect/api.js
var USER_AGENT = `opentunnel-sdk/${package_default.version}`;
var CONNECT_ERRORS = /* @__PURE__ */ new Set([
  "ConnectionRefused",
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "FailedToOpenSocket",
  "UND_ERR_CONNECT_TIMEOUT"
]);
var errorCode = (cause) => {
  if (typeof cause !== "object" || cause === null)
    return void 0;
  const { code, cause: inner } = cause;
  return typeof code === "string" ? code : errorCode(inner);
};
var repeatFor = (request) => request.method === "GET" || request.method === "POST" && request.url.endsWith("/certificate") ? "idempotent" : "once";
var retryableError = (error, repeat) => HttpClientError.isHttpClientError(error) && error.reason._tag === "TransportError" && (repeat === "idempotent" || CONNECT_ERRORS.has(errorCode(error.reason.cause) ?? ""));
var withRetries = (client) => HttpClient.transform(client, (effect, request) => {
  const repeat = repeatFor(request);
  const wait = (attempt3, retryAfter) => {
    const [min, max] = api_retry_exports.retryDelayMs(attempt3, retryAfter);
    return Effect.sleep(min + Math.random() * (max - min));
  };
  const attempt2 = (n) => Effect.matchEffect(effect, {
    onFailure: (error) => n < api_retry_exports.RETRIES && retryableError(error, repeat) ? Effect.andThen(wait(n), () => attempt2(n + 1)) : Effect.fail(error),
    onSuccess: (response) => n < api_retry_exports.RETRIES && api_retry_exports.retryableStatus(response.status, repeat) ? Effect.andThen(wait(n, response.headers["retry-after"]), () => attempt2(n + 1)) : Effect.succeed(response)
  });
  return attempt2(0);
});
var OpenTunnelApiClient = class _OpenTunnelApiClient extends Context2.Service()("@opentunnel/client/OpenTunnelApiClient") {
  /** `fetch` replaces the runtime's for API calls, as a proxy needs on some runtimes. */
  static layer(options) {
    return Layer.effect(_OpenTunnelApiClient, Effect.gen(function* () {
      const httpClient = (yield* HttpClient.HttpClient).pipe(HttpClient.mapRequest(HttpClientRequest.setHeader("user-agent", USER_AGENT)), withRetries);
      const client = yield* HttpApiClient.makeWith(Api, {
        baseUrl: options.api,
        httpClient
      });
      return {
        client,
        authorized: (token) => HttpApiClient.makeWith(Api, {
          baseUrl: options.api,
          httpClient: httpClient.pipe(HttpClient.mapRequest(HttpClientRequest.bearerToken(token)))
        })
      };
    })).pipe(Layer.provide(options.fetch ? FetchHttpClient.layer.pipe(Layer.provide(Layer.succeed(FetchHttpClient.Fetch, options.fetch))) : FetchHttpClient.layer));
  }
};

// ../../node_modules/@opentunnel/client/dist/effect/csr.js
var der = (tag, ...contents) => {
  const body = concat(contents);
  const length = body.length < 128 ? [body.length] : (() => {
    const bytes = [];
    for (let n = body.length; n > 0; n >>= 8)
      bytes.unshift(n & 255);
    return [128 | bytes.length, ...bytes];
  })();
  return concat([new Uint8Array([tag, ...length]), body]);
};
var concat = (parts) => {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};
var sequence = (...contents) => der(48, ...contents);
var set = (...contents) => der(49, ...contents);
var utf8 = (value) => der(12, new TextEncoder().encode(value));
var dnsName = (value) => der(130, new TextEncoder().encode(value));
var oid = (dotted) => {
  const [first, second, ...rest] = dotted.split(".").map(Number);
  const bytes = [first * 40 + second];
  for (const arc of rest) {
    const encoded = [arc & 127];
    for (let n = arc >> 7; n > 0; n >>= 7)
      encoded.unshift(n & 127 | 128);
    bytes.push(...encoded);
  }
  return der(6, new Uint8Array(bytes));
};
var integer = (bytes) => {
  let start = 0;
  while (start < bytes.length - 1 && bytes[start] === 0)
    start++;
  const trimmed = bytes.subarray(start);
  return der(2, trimmed[0] & 128 ? concat([new Uint8Array([0]), trimmed]) : trimmed);
};
var COMMON_NAME = "2.5.4.3";
var EXTENSION_REQUEST = "1.2.840.113549.1.9.14";
var SUBJECT_ALT_NAME = "2.5.29.17";
var ECDSA_WITH_SHA256 = "1.2.840.10045.4.3.2";
async function certificateRequest(hostname, keys) {
  const publicKey = new Uint8Array(await crypto.subtle.exportKey("spki", keys.publicKey));
  const info = sequence(der(2, new Uint8Array([0])), sequence(set(sequence(oid(COMMON_NAME), utf8(hostname)))), publicKey, der(160, sequence(oid(EXTENSION_REQUEST), set(sequence(sequence(oid(SUBJECT_ALT_NAME), der(4, sequence(dnsName(hostname), dnsName(`*.${hostname}`)))))))));
  const raw = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, keys.privateKey, info));
  const signature = sequence(integer(raw.subarray(0, 32)), integer(raw.subarray(32)));
  const request = sequence(info, sequence(oid(ECDSA_WITH_SHA256)), der(3, new Uint8Array([0]), signature));
  const base64 = Buffer.from(request).toString("base64").replace(/.{1,64}/g, "$&\n");
  return `-----BEGIN CERTIFICATE REQUEST-----
${base64}-----END CERTIFICATE REQUEST-----`;
}

// ../../node_modules/@opentunnel/client/dist/effect/errors.js
import { Schema as Schema7 } from "effect";
var OpenTunnelClientError = class extends Schema7.TaggedError()("OpenTunnelClientError", {
  message: Schema7.String,
  /** The bridge's `attach_error` code when attaching failed, such as `bad_token` or `route_conflict`. */
  code: Schema7.optional(Schema7.String),
  cause: Schema7.optional(Schema7.Defect())
}) {
};
var OpenTunnelStorageError = class extends Schema7.TaggedError()("OpenTunnelStorageError", { message: Schema7.String, cause: Schema7.optional(Schema7.Defect()) }) {
};

// ../../node_modules/@opentunnel/client/dist/effect/storage.js
import { Effect as Effect2 } from "effect";
import * as Fs from "node:fs/promises";
import * as Os from "node:os";
import * as Path from "node:path";
function xdg(options = {}) {
  const env = options.env ?? process.env;
  const home = options.home ?? Os.homedir();
  const dataHome = env.XDG_DATA_HOME ?? Path.join(home, ".local", "share");
  const dataRoot = Path.join(dataHome, "opentunnel");
  const profileData = (profile) => Path.join(dataRoot, profile);
  const readOptional = (path4) => Effect2.tryPromise({
    try: () => Fs.readFile(path4, "utf8"),
    catch: (cause) => cause
  }).pipe(Effect2.catch((cause) => Effect2.gen(function* () {
    if (typeof cause === "object" && cause !== null && "code" in cause && cause.code === "ENOENT") {
      return void 0;
    }
    return yield* new OpenTunnelStorageError({ message: `Failed to read ${path4}`, cause });
  })));
  const profiles = Effect2.fn("OpenTunnelStorage.profiles")(function* () {
    const entries = yield* Effect2.tryPromise({
      try: () => Fs.readdir(dataRoot, { withFileTypes: true }),
      catch: (cause) => cause
    }).pipe(Effect2.catch((cause) => Effect2.gen(function* () {
      if (typeof cause === "object" && cause !== null && "code" in cause && cause.code === "ENOENT") {
        return [];
      }
      return yield* new OpenTunnelStorageError({
        message: `Failed to list ${dataRoot}`,
        cause
      });
    })));
    return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  });
  const load = Effect2.fn("OpenTunnelStorage.load")(function* (profile) {
    const root = profileData(profile);
    const metadata = yield* readOptional(Path.join(root, "tunnel.json"));
    if (!metadata)
      return void 0;
    const [token, privateKey, certificate, chain] = yield* Effect2.all([
      readOptional(Path.join(root, "token")),
      readOptional(Path.join(root, "private-key.pem")),
      readOptional(Path.join(root, "certificate.pem")),
      readOptional(Path.join(root, "chain.pem"))
    ]);
    if (!token || !privateKey || !certificate || chain === void 0) {
      return yield* new OpenTunnelStorageError({
        message: `Incomplete tunnel identity for ${profile}`
      });
    }
    const value = JSON.parse(metadata);
    return {
      id: value.id,
      hostname: value.hostname,
      token: token.trim(),
      privateKey,
      certificate,
      chain,
      certificateExpiry: new Date(value.certificateExpiry)
    };
  });
  const loadPending = Effect2.fn("OpenTunnelStorage.loadPending")(function* (profile) {
    const root = profileData(profile);
    const metadata = yield* readOptional(Path.join(root, "pending.json"));
    if (!metadata)
      return void 0;
    const [token, privateKey] = yield* Effect2.all([
      readOptional(Path.join(root, "token")),
      readOptional(Path.join(root, "private-key.pem"))
    ]);
    if (!token || !privateKey) {
      return yield* new OpenTunnelStorageError({
        message: `Incomplete pending tunnel identity for ${profile}`
      });
    }
    const value = JSON.parse(metadata);
    return {
      id: value.id,
      hostname: value.hostname,
      token: token.trim(),
      privateKey,
      csr: value.csr
    };
  });
  return {
    profiles: () => profiles(),
    load: (profile) => load(profile),
    loadPending: (profile) => loadPending(profile),
    savePending: (profile, tunnel) => Effect2.tryPromise({
      try: async () => {
        const root = profileData(profile);
        await Fs.mkdir(root, { recursive: true, mode: 448 });
        await Promise.all([
          Fs.writeFile(Path.join(root, "pending.json"), JSON.stringify({ id: tunnel.id, hostname: tunnel.hostname, csr: tunnel.csr }, null, 2), { mode: 384 }),
          Fs.writeFile(Path.join(root, "token"), `${tunnel.token}
`, { mode: 384 }),
          Fs.writeFile(Path.join(root, "private-key.pem"), tunnel.privateKey, { mode: 384 })
        ]);
      },
      catch: (cause) => new OpenTunnelStorageError({
        message: `Failed to save pending tunnel identity for ${profile}`,
        cause
      })
    }),
    save: (profile, tunnel) => Effect2.tryPromise({
      try: async () => {
        const root = profileData(profile);
        await Fs.mkdir(root, { recursive: true, mode: 448 });
        await Promise.all([
          Fs.writeFile(Path.join(root, "tunnel.json"), JSON.stringify({
            id: tunnel.id,
            hostname: tunnel.hostname,
            certificateExpiry: tunnel.certificateExpiry.toISOString()
          }, null, 2), { mode: 384 }),
          Fs.writeFile(Path.join(root, "token"), `${tunnel.token}
`, { mode: 384 }),
          Fs.writeFile(Path.join(root, "private-key.pem"), tunnel.privateKey, { mode: 384 }),
          Fs.writeFile(Path.join(root, "certificate.pem"), tunnel.certificate, { mode: 384 }),
          Fs.writeFile(Path.join(root, "chain.pem"), tunnel.chain, { mode: 384 })
        ]);
        await Fs.rm(Path.join(root, "pending.json"), { force: true });
      },
      catch: (cause) => new OpenTunnelStorageError({
        message: `Failed to save tunnel identity for ${profile}`,
        cause
      })
    }),
    remove: (profile) => Effect2.tryPromise({
      try: () => Fs.rm(profileData(profile), { recursive: true, force: true }),
      catch: (cause) => new OpenTunnelStorageError({
        message: `Failed to remove tunnel identity for ${profile}`,
        cause
      })
    }),
    list: () => profiles().pipe(Effect2.flatMap((names) => Effect2.forEach(names, (profile) => load(profile).pipe(Effect2.map((tunnel) => tunnel ? { profile, tunnel } : void 0)))), Effect2.map((entries) => entries.filter((entry) => entry !== void 0)))
  };
}

// ../../node_modules/@opentunnel/client/dist/effect/proxy.js
import { createRequire } from "node:module";
import * as Net from "node:net";
var SCHEMES = /* @__PURE__ */ new Set(["http:", "https:"]);
var parseProxy = (value, source) => {
  const trimmed = value.trim();
  let url;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`);
  } catch {
    throw new Error(`${source} is not a valid proxy URL`);
  }
  if (!SCHEMES.has(url.protocol)) {
    throw new Error(`${source} uses an unsupported proxy scheme '${url.protocol.slice(0, -1)}': OpenTunnel connects through http:// and https:// proxies`);
  }
  return url;
};
var secure = (url) => url.protocol === "https:" || url.protocol === "wss:";
var sameAddress = (entry, host) => {
  const [address2, bits] = entry.split("/", 2);
  const family = Net.isIP(address2);
  if (family === 0 || Net.isIP(host) !== family)
    return false;
  const type = family === 4 ? "ipv4" : "ipv6";
  const list = new Net.BlockList();
  if (bits === void 0)
    list.addAddress(address2, type);
  else if (/^\d+$/.test(bits))
    list.addSubnet(address2, Number(bits), type);
  else
    return false;
  return list.check(host, type);
};
var bypassesProxy = (url, noProxy) => {
  const host = url.hostname.toLowerCase().replace(/^\[(.*)\]$/, "$1");
  const port = url.port === "" ? secure(url) ? 443 : 80 : Number(url.port);
  for (const raw of noProxy.toLowerCase().split(/[\s,]+/)) {
    if (raw === "")
      continue;
    if (raw === "*")
      return true;
    let entry = raw;
    let entryPort;
    const bracketed = /^\[([^\]]+)\](?::(\d+))?$/.exec(raw);
    if (bracketed) {
      entry = bracketed[1];
      entryPort = bracketed[2] === void 0 ? void 0 : Number(bracketed[2]);
    } else {
      const parts = raw.split(":");
      if (parts.length === 2 && /^\d+$/.test(parts[1])) {
        entry = parts[0];
        entryPort = Number(parts[1]);
      }
    }
    if (entryPort !== void 0 && entryPort !== port)
      continue;
    if (sameAddress(entry, host))
      return true;
    const domain = entry.replace(/^\*?\./, "");
    if (domain !== "" && (host === domain || host.endsWith(`.${domain}`)))
      return true;
  }
  return false;
};
var proxyFromEnv = (url, env) => {
  const names = secure(url) ? ["HTTPS_PROXY", "https_proxy", "ALL_PROXY", "all_proxy"] : ["HTTP_PROXY", "http_proxy", "ALL_PROXY", "all_proxy"];
  const name = names.find((name2) => env[name2]?.trim());
  if (name === void 0)
    return void 0;
  if (bypassesProxy(url, env.NO_PROXY || env.no_proxy || ""))
    return void 0;
  return parseProxy(env[name], name);
};
var runtimeWebSocket = (url, options) => new WebSocket(url, options);
var withInit = (fetch2, extra) => ((input, init) => fetch2(input, { ...init, ...extra }));
var loadUndici = () => {
  try {
    return createRequire(import.meta.url)("undici");
  } catch (cause) {
    throw new Error("The proxy option needs the 'undici' package on Node: install it next to @opentunnel/client, or let Node use HTTPS_PROXY with NODE_USE_ENV_PROXY=1", { cause });
  }
};
var runtime = () => "Bun" in globalThis ? "bun" : "Deno" in globalThis ? "deno" : "node";
var makeTransport = (proxy, env = process.env) => {
  const explicit = proxy === void 0 ? void 0 : parseProxy(proxy, "The proxy option").href;
  switch (runtime()) {
    case "bun":
      return {
        ...explicit === void 0 ? {} : { fetch: withInit(globalThis.fetch, { proxy: explicit }) },
        webSocket: (url, protocols, headers) => {
          const selected = explicit ?? proxyFromEnv(url, env)?.href;
          return runtimeWebSocket(url, { protocols, headers, ...selected ? { proxy: selected } : {} });
        }
      };
    case "deno": {
      if (explicit === void 0)
        break;
      const Deno = globalThis.Deno;
      const client = Deno.createHttpClient({ proxy: { url: explicit } });
      return {
        fetch: withInit(globalThis.fetch, { client }),
        webSocket: (url, protocols, headers) => runtimeWebSocket(url, { protocols, headers, client })
      };
    }
    case "node": {
      if (explicit === void 0)
        break;
      const undici = loadUndici();
      const dispatcher = new undici.ProxyAgent({ uri: explicit, proxyTunnel: true });
      return {
        fetch: withInit(undici.fetch, { dispatcher }),
        webSocket: (url, protocols, headers) => new undici.WebSocket(url, { protocols, headers, dispatcher })
      };
    }
  }
  return { webSocket: (url, protocols, headers) => runtimeWebSocket(url, { protocols, headers }) };
};

// ../../node_modules/@opentunnel/client/dist/effect/tunnel.js
import { Option as Option2 } from "effect";
import * as Net2 from "node:net";
import { Duplex } from "node:stream";
import * as Tls from "node:tls";

// ../../node_modules/@opentunnel/protocol/dist/bridge-protocol.js
var bridge_protocol_exports = {};
__export(bridge_protocol_exports, {
  AttachErrorMessage: () => AttachErrorMessage,
  AttachMessage: () => AttachMessage,
  AttachedMessage: () => AttachedMessage,
  BridgeErrorCode: () => BridgeErrorCode,
  BridgeProtocol: () => bridge_protocol_exports,
  BridgeTiming: () => BridgeTiming,
  ClientControlMessage: () => ClientControlMessage,
  ClientInfo: () => ClientInfo,
  ConnID: () => ConnID,
  ControlMessage: () => ControlMessage,
  DataFrame: () => DataFrame,
  DrainMessage: () => DrainMessage,
  EndMessage: () => EndMessage,
  OpenMessage: () => OpenMessage,
  PingMessage: () => PingMessage,
  PongMessage: () => PongMessage,
  ResetMessage: () => ResetMessage,
  ServerControlMessage: () => ServerControlMessage,
  WEBSOCKET_SUBPROTOCOL: () => WEBSOCKET_SUBPROTOCOL,
  buildDataFrame: () => buildDataFrame,
  decodeServerMessage: () => decodeServerMessage,
  parseDataFrame: () => parseDataFrame
});
import { Option, Schema as Schema8 } from "effect";
var ConnID = Schema8.Int.check(Schema8.isBetween({ minimum: 0, maximum: 4294967295 }));
var ClientInfo = class extends Schema8.Class("BridgeProtocol/ClientInfo")({
  version: Schema8.String,
  max_conns: Schema8.Number
}) {
};
var AttachMessage = class extends Schema8.Class("BridgeProtocol/AttachMessage")({
  type: Schema8.Literal("attach"),
  token: Schema8.String,
  transport: Schema8.Literal("ws"),
  client: ClientInfo,
  routes: Schema8.Array(Schema8.String).pipe(Schema8.optional)
}) {
};
var AttachedMessage = class extends Schema8.Class("BridgeProtocol/AttachedMessage")({
  type: Schema8.Literal("attached"),
  session: Schema8.String,
  routes: Schema8.Array(Schema8.String),
  heartbeat_ms: Schema8.Number,
  idle_timeout_ms: Schema8.Number
}) {
};
var AttachErrorMessage = class extends Schema8.Class("BridgeProtocol/AttachErrorMessage")({
  type: Schema8.Literal("attach_error"),
  code: Schema8.String
}) {
};
var PingMessage = class extends Schema8.Class("BridgeProtocol/PingMessage")({
  type: Schema8.Literal("ping"),
  time_sent: Schema8.Number
}) {
};
var PongMessage = class extends Schema8.Class("BridgeProtocol/PongMessage")({
  type: Schema8.Literal("pong"),
  time_sent: Schema8.Number
}) {
};
var DrainMessage = class extends Schema8.Class("BridgeProtocol/DrainMessage")({
  type: Schema8.Literal("drain"),
  reason: Schema8.String
}) {
};
var OpenMessage = class extends Schema8.Class("BridgeProtocol/OpenMessage")({
  type: Schema8.Literal("open"),
  conn: ConnID,
  peer: Schema8.String,
  sni: Schema8.String,
  alpn: Schema8.String
}) {
};
var EndMessage = class extends Schema8.Class("BridgeProtocol/EndMessage")({
  type: Schema8.Literal("end"),
  conn: ConnID
}) {
};
var ResetMessage = class extends Schema8.Class("BridgeProtocol/ResetMessage")({
  type: Schema8.Literal("reset"),
  conn: ConnID,
  code: Schema8.String
}) {
};
var ClientControlMessage = Schema8.Union([
  AttachMessage,
  PingMessage,
  PongMessage,
  DrainMessage,
  EndMessage,
  ResetMessage
]);
var ServerControlMessage = Schema8.Union([
  AttachedMessage,
  AttachErrorMessage,
  PingMessage,
  PongMessage,
  DrainMessage,
  OpenMessage,
  EndMessage,
  ResetMessage
]);
var decodeServerControl = Schema8.decodeUnknownOption(ServerControlMessage);
function decodeServerMessage(text) {
  try {
    return decodeServerControl(JSON.parse(text));
  } catch {
    return Option.none();
  }
}
var ControlMessage = Schema8.Union([
  AttachMessage,
  AttachedMessage,
  AttachErrorMessage,
  PingMessage,
  PongMessage,
  DrainMessage,
  OpenMessage,
  EndMessage,
  ResetMessage
]);
var WEBSOCKET_SUBPROTOCOL = "opentunnel";
var BridgeErrorCode = {
  BAD_ATTACH: "bad_attach",
  BAD_TOKEN: "bad_token",
  TUNNEL_NOT_BOUND: "tunnel_not_bound",
  CERT_NOT_READY: "cert_not_ready",
  REPLACED: "replaced",
  UPSTREAM_CONNECT_FAILED: "upstream_connect_failed",
  UPSTREAM_IO_ERROR: "upstream_io_error",
  CLIENT_IO_ERROR: "client_io_error",
  IDLE_TIMEOUT: "idle_timeout",
  ROUTE_CONFLICT: "route_conflict",
  INVALID_ROUTE: "invalid_route",
  UNKNOWN_ROUTE: "unknown_route",
  TOO_MANY_CONNECTIONS: "too_many_connections"
};
var BridgeTiming = {
  HEARTBEAT_MS: 15e3,
  IDLE_TIMEOUT_MS: 45e3,
  CONNECT_TIMEOUT_MS: 1e4,
  RECONNECT_BACKOFF_MIN_MS: 250,
  RECONNECT_BACKOFF_MAX_MS: 3e4
};
var DataFrame = {
  CONN_ID_SIZE: 4,
  // bytes
  MAX_PAYLOAD_SIZE: 32768
  // 32 KiB recommended max per frame
};
function parseDataFrame(data) {
  if (data.length < DataFrame.CONN_ID_SIZE) {
    return null;
  }
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const conn = view.getUint32(0, false);
  const payload = data.slice(DataFrame.CONN_ID_SIZE);
  return { conn, payload };
}
function buildDataFrame(conn, payload) {
  const result = new Uint8Array(DataFrame.CONN_ID_SIZE + payload.length);
  const view = new DataView(result.buffer);
  view.setUint32(0, conn, false);
  result.set(payload, DataFrame.CONN_ID_SIZE);
  return result;
}

// ../../node_modules/@opentunnel/protocol/dist/names.js
var names_exports = {};
__export(names_exports, {
  LABEL_PATTERN: () => LABEL_PATTERN,
  Names: () => names_exports,
  ROOT_ROUTE: () => ROOT_ROUTE,
  isValidProfile: () => isValidProfile,
  isValidRoute: () => isValidRoute,
  parseTarget: () => parseTarget,
  publicHostname: () => publicHostname,
  routeForSni: () => routeForSni
});
var ROOT_ROUTE = "@";
var LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
var label = LABEL_PATTERN;
var isValidRoute = (value) => value === ROOT_ROUTE || label.test(value);
var publicHostname = (route, hostname) => route === ROOT_ROUTE ? hostname : `${route}.${hostname}`;
var isValidProfile = (value) => label.test(value);
var routeForSni = (sni, hostname) => {
  const name = sni.toLowerCase();
  const host = hostname.toLowerCase();
  if (name === host)
    return ROOT_ROUTE;
  const suffix = `.${host}`;
  if (!name.endsWith(suffix))
    return void 0;
  const route = name.slice(0, -suffix.length);
  return label.test(route) ? route : void 0;
};
var parseTarget = (value) => {
  const separator = value.lastIndexOf(":");
  if (separator === -1)
    return void 0;
  const portText = value.slice(separator + 1);
  if (!/^\d{1,5}$/.test(portText))
    return void 0;
  const port = Number(portText);
  if (port < 1 || port > 65535)
    return void 0;
  let host = value.slice(0, separator);
  if (host.startsWith("[")) {
    if (!host.endsWith("]"))
      return void 0;
    host = host.slice(1, -1);
  }
  if (!host || !/^[A-Za-z0-9.\-:_]+$/.test(host))
    return void 0;
  return { host, port };
};

// ../../node_modules/@opentunnel/protocol/dist/proxy-protocol.js
var proxy_protocol_exports = {};
__export(proxy_protocol_exports, {
  PUBLIC_PORT: () => PUBLIC_PORT,
  ProxyProtocol: () => proxy_protocol_exports,
  V2_SIGNATURE: () => V2_SIGNATURE,
  VERSIONS: () => VERSIONS,
  formatAddress: () => formatAddress,
  header: () => header,
  isVersion: () => isVersion,
  parsePeer: () => parsePeer
});
var VERSIONS = ["v1", "v2"];
var isVersion = (value) => value === "v1" || value === "v2";
var PUBLIC_PORT = 443;
var V2_SIGNATURE = Uint8Array.of(13, 10, 13, 10, 0, 13, 10, 81, 85, 73, 84, 10);
var V2_PROXY = 33;
var V2_LOCAL = 32;
var V2_TCP4 = 17;
var V2_TCP6 = 33;
var V2_UNSPEC = 0;
var PP2_TYPE_AUTHORITY = 2;
var parseIpv4 = (value) => {
  const parts = value.split(".");
  if (parts.length !== 4)
    return void 0;
  const bytes = new Uint8Array(4);
  for (const [index, part] of parts.entries()) {
    if (!/^(?:0|[1-9][0-9]{0,2})$/.test(part))
      return void 0;
    const octet = Number(part);
    if (octet > 255)
      return void 0;
    bytes[index] = octet;
  }
  return bytes;
};
var parseGroups = (value, allowIpv4) => {
  if (value === "")
    return [];
  const groups = [];
  const parts = value.split(":");
  for (const [index, part] of parts.entries()) {
    if (allowIpv4 && index === parts.length - 1 && part.includes(".")) {
      const ipv4 = parseIpv4(part);
      if (!ipv4)
        return void 0;
      groups.push(ipv4[0] << 8 | ipv4[1], ipv4[2] << 8 | ipv4[3]);
      continue;
    }
    if (!/^[0-9A-Fa-f]{1,4}$/.test(part))
      return void 0;
    groups.push(Number.parseInt(part, 16));
  }
  return groups;
};
var parseIpv6 = (value) => {
  const gap = value.indexOf("::");
  let groups;
  if (gap === -1) {
    groups = parseGroups(value, true);
    if (groups?.length !== 8)
      return void 0;
  } else {
    if (value.indexOf("::", gap + 1) !== -1)
      return void 0;
    const head = parseGroups(value.slice(0, gap), false);
    const tail = parseGroups(value.slice(gap + 2), true);
    if (!head || !tail || head.length + tail.length > 7)
      return void 0;
    groups = [...head, ...new Array(8 - head.length - tail.length).fill(0), ...tail];
  }
  const bytes = new Uint8Array(16);
  for (const [index, group] of groups.entries()) {
    bytes[index * 2] = group >> 8;
    bytes[index * 2 + 1] = group & 255;
  }
  return bytes;
};
var parsePort = (value) => {
  if (!/^[0-9]{1,5}$/.test(value))
    return void 0;
  const port = Number(value);
  return port <= 65535 ? port : void 0;
};
var isIpv4Mapped = (bytes) => bytes.subarray(0, 10).every((byte) => byte === 0) && bytes[10] === 255 && bytes[11] === 255;
var address = (bytes, port) => bytes.length === 16 && isIpv4Mapped(bytes) ? { family: 4, bytes: bytes.slice(12), port } : bytes.length === 4 ? { family: 4, bytes, port } : { family: 6, bytes, port };
var parsePeer = (peer) => {
  const bare = parseIpv4(peer) ?? parseIpv6(peer);
  if (bare)
    return address(bare, 0);
  if (peer.startsWith("[")) {
    const close = peer.indexOf("]:");
    if (close === -1)
      return void 0;
    const bytes2 = parseIpv6(peer.slice(1, close));
    const port2 = parsePort(peer.slice(close + 2));
    return bytes2 && port2 !== void 0 ? address(bytes2, port2) : void 0;
  }
  const separator = peer.lastIndexOf(":");
  if (separator === -1)
    return void 0;
  const bytes = parseIpv4(peer.slice(0, separator));
  const port = parsePort(peer.slice(separator + 1));
  return bytes && port !== void 0 ? address(bytes, port) : void 0;
};
var formatAddress = (value) => {
  if (value.family === 4)
    return [...value.bytes].join(".");
  const groups = Array.from({ length: 8 }, (_, index) => value.bytes[index * 2] << 8 | value.bytes[index * 2 + 1]);
  let bestStart = -1;
  let bestLength = 1;
  for (let start = 0; start < 8; ) {
    if (groups[start] !== 0) {
      start++;
      continue;
    }
    let end = start;
    while (end < 8 && groups[end] === 0)
      end++;
    if (end - start > bestLength) {
      bestStart = start;
      bestLength = end - start;
    }
    start = end;
  }
  const hex = (list) => list.map((group) => group.toString(16)).join(":");
  if (bestStart === -1)
    return hex(groups);
  return `${hex(groups.slice(0, bestStart))}::${hex(groups.slice(bestStart + bestLength))}`;
};
var encoder = new TextEncoder();
var header = (version, peer, sni) => {
  const source = parsePeer(peer);
  return version === "v1" ? v1(source) : v2(source, sni);
};
var v1 = (source) => {
  if (!source)
    return encoder.encode("PROXY UNKNOWN\r\n");
  const [protocol, destination] = source.family === 4 ? ["TCP4", "0.0.0.0"] : ["TCP6", "::"];
  return encoder.encode(`PROXY ${protocol} ${formatAddress(source)} ${destination} ${source.port} ${PUBLIC_PORT}\r
`);
};
var v2 = (source, sni) => {
  const authority = encoder.encode(sni);
  const tlv = authority.length > 0 && authority.length <= 255 ? 3 + authority.length : 0;
  const addresses = source === void 0 ? 0 : source.family === 4 ? 12 : 36;
  const length = addresses + tlv;
  const out = new Uint8Array(16 + length);
  const view = new DataView(out.buffer);
  out.set(V2_SIGNATURE, 0);
  out[12] = source ? V2_PROXY : V2_LOCAL;
  out[13] = source === void 0 ? V2_UNSPEC : source.family === 4 ? V2_TCP4 : V2_TCP6;
  view.setUint16(14, length);
  let offset = 16;
  if (source) {
    const size = source.bytes.length;
    out.set(source.bytes, offset);
    offset += size * 2;
    view.setUint16(offset, source.port);
    view.setUint16(offset + 2, PUBLIC_PORT);
    offset += 4;
  }
  if (tlv > 0) {
    out[offset] = PP2_TYPE_AUTHORITY;
    view.setUint16(offset + 1, authority.length);
    out.set(authority, offset + 3);
  }
  return out;
};

// ../../node_modules/@opentunnel/client/dist/effect/routes.js
var ROOT_ROUTE2 = names_exports.ROOT_ROUTE;
var ROUTE_LABEL_PATTERN = names_exports.LABEL_PATTERN;
var isValidRouteName = (name) => names_exports.isValidRoute(name);
var publicUrl = (route, hostname) => `https://${names_exports.publicHostname(route, hostname)}`;
var publicUrls = (routes, hostname) => Object.fromEntries(Object.keys(routes).map((route) => [route, publicUrl(route, hostname)]));

// ../../node_modules/@opentunnel/client/dist/effect/tunnel.js
var VERSION = "0.1.0";
var MAX_CONNS = 256;
var HIGH_WATER_MARK = 1024 * 1024;
var LOW_WATER_MARK = 256 * 1024;
var STALLED_CHANNEL_BYTES = 8 * 1024 * 1024;
var DAY_MS = 24 * 60 * 60 * 1e3;
var CERTIFICATE_CHECK_FRESH_MS = 12 * 60 * 60 * 1e3;
var CERTIFICATE_CHECK_DUE_MS = 60 * 1e3;
var RENEWAL_WINDOW_MS = 30 * DAY_MS;
var OpenTunnelAttachError = class extends Error {
  code;
  constructor(code) {
    super(code === bridge_protocol_exports.BridgeErrorCode.ROUTE_CONFLICT ? `Bridge attach failed: ${code} (another client holds a route)` : `Bridge attach failed: ${code}`);
    this.code = code;
  }
};
var fatalAttachCodes = /* @__PURE__ */ new Set([
  bridge_protocol_exports.BridgeErrorCode.BAD_TOKEN,
  bridge_protocol_exports.BridgeErrorCode.CERT_NOT_READY
]);
var ROUTE_KEYS = /* @__PURE__ */ new Set(["target", "proxyProtocol"]);
var resolveRoute = (name, value) => {
  if (!isValidRouteName(name))
    throw new Error(`Invalid route name '${name}'`);
  let target = value;
  let proxyProtocol;
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    for (const key of Object.keys(value)) {
      if (!ROUTE_KEYS.has(key)) {
        throw new Error(`Unknown option '${key}' for route '${name}': expected target or proxyProtocol`);
      }
    }
    const options = value;
    if (options.target === void 0)
      throw new Error(`Route '${name}' has no target`);
    target = options.target;
    if (options.proxyProtocol !== void 0) {
      if (!proxy_protocol_exports.isVersion(options.proxyProtocol)) {
        throw new Error(`Invalid proxyProtocol '${String(options.proxyProtocol)}' for route '${name}': use "v1" or "v2"`);
      }
      proxyProtocol = options.proxyProtocol;
    }
  }
  const parsed = typeof target === "string" ? names_exports.parseTarget(target) : void 0;
  if (!parsed)
    throw new Error(`Invalid target '${String(target)}' for route '${name}': use host:port`);
  return proxyProtocol === void 0 ? { target: parsed } : { target: parsed, proxyProtocol };
};
var validateRoutes = (routes) => {
  for (const [name, value] of Object.entries(routes))
    resolveRoute(name, value);
};
var resolveRoutes = (routes) => new Map(Object.entries(routes).map(([name, value]) => [name, resolveRoute(name, value)]));
var secureContextFor = (identity) => Tls.createSecureContext({
  key: identity.privateKey,
  cert: `${identity.certificate}
${identity.chain}`
});
var sameNames = (left, right) => {
  const a = Object.keys(left).sort();
  const b = Object.keys(right).sort();
  return a.length === b.length && a.every((name, index) => name === b[index]);
};
var backoff = (attempt2) => {
  const base = Math.min(bridge_protocol_exports.BridgeTiming.RECONNECT_BACKOFF_MIN_MS * 2 ** Math.min(attempt2, 16), bridge_protocol_exports.BridgeTiming.RECONNECT_BACKOFF_MAX_MS);
  return Math.round(base / 2 + Math.random() * (base / 2));
};
var Tunnel = class {
  options;
  routes;
  resolved;
  identity;
  secureContext;
  refreshTimer;
  refreshAbort = new AbortController();
  transport;
  session;
  shutdown = false;
  wake;
  status;
  ready;
  closed;
  constructor(options) {
    this.options = options;
    this.resolved = resolveRoutes(options.routes);
    this.transport = options.transport ?? makeTransport();
    this.routes = { ...options.routes };
    this.identity = options.identity;
    this.secureContext = secureContextFor(options.identity);
    this.status = {
      state: "connecting",
      hostname: options.identity.hostname,
      routes: this.routes,
      connections: 0
    };
    let ready;
    let failed;
    this.ready = new Promise((resolve, reject) => {
      ready = resolve;
      failed = reject;
    });
    this.closed = this.run(ready).then(() => ready(), (error) => {
      failed(error);
      throw error;
    });
    this.ready.catch(() => void 0);
    void this.refreshCertificate();
  }
  /**
   * Fetches the server's current certificate and, when the server has
   * renewed it, uses it for new connections. Checks on start, then on a timer.
   */
  async refreshCertificate() {
    if (this.shutdown)
      return;
    try {
      const url = new URL(`/api/tunnel/${encodeURIComponent(this.identity.id)}/certificate`, this.options.api);
      const response = await (this.transport.fetch ?? fetch)(url, {
        headers: { authorization: `Bearer ${this.identity.token}` },
        signal: this.refreshAbort.signal
      });
      const body = response.ok ? await response.json() : void 0;
      const state = body?.state;
      if (state?.type === "ready" && state.certificate && state.expiry && state.certificate !== this.identity.certificate) {
        const renewed = {
          ...this.identity,
          certificate: state.certificate,
          chain: state.chain ?? "",
          certificateExpiry: new Date(state.expiry)
        };
        this.secureContext = secureContextFor(renewed);
        this.identity = renewed;
        this.options.onRenewed?.(renewed);
        this.emit({ type: "certificate-renewed", expiry: state.expiry });
      }
    } catch {
    }
    if (this.shutdown)
      return;
    const due = this.identity.certificateExpiry.getTime() - Date.now() < RENEWAL_WINDOW_MS;
    this.refreshTimer = setTimeout(() => void this.refreshCertificate(), due ? CERTIFICATE_CHECK_DUE_MS : CERTIFICATE_CHECK_FRESH_MS);
    this.refreshTimer.unref?.();
  }
  getStatus() {
    return { ...this.status, routes: { ...this.status.routes } };
  }
  getUrls() {
    return publicUrls(this.routes, this.identity.hostname);
  }
  /**
   * Replaces the routes. Changing only targets applies to new connections
   * immediately; adding or removing names re-attaches the bridge.
   */
  setRoutes(routes) {
    const resolved = resolveRoutes(routes);
    const previous = this.routes;
    this.resolved = resolved;
    this.routes = { ...routes };
    this.status.routes = this.routes;
    if (!sameNames(previous, this.routes))
      this.session?.end({ type: "routes-changed" });
    this.wake?.();
  }
  close() {
    this.shutdown = true;
    clearTimeout(this.refreshTimer);
    this.refreshAbort.abort();
    this.session?.end({ type: "shutdown" });
    this.wake?.();
    return this.closed.catch(() => void 0);
  }
  emit(event) {
    this.options.onEvent(event);
  }
  sleep(ms) {
    return new Promise((resolve) => {
      const timer = setTimeout(done, ms);
      function done() {
        clearTimeout(timer);
        resolve();
      }
      this.wake = done;
    }).finally(() => {
      this.wake = void 0;
    });
  }
  async run(onReady) {
    let attempt2 = 0;
    try {
      while (!this.shutdown) {
        if (Object.keys(this.routes).length === 0) {
          this.status.state = "waiting-routes";
          await this.sleep(2 ** 31 - 1);
          continue;
        }
        this.status.state = "connecting";
        this.emit({ type: "connecting", attempt: attempt2 });
        const session = new Session(this.options, this.transport, this.routes, () => this.secureContext, {
          emit: (event) => this.emit(event),
          route: (route) => this.resolved.get(route),
          attached: (sessionID) => {
            this.status.state = "connected";
            this.status.session = sessionID;
            this.status.lastError = void 0;
            this.status.connectedAt = Date.now();
            onReady();
          },
          connections: (count) => {
            this.status.connections = count;
          }
        });
        this.session = session;
        const end = await session.run();
        this.session = void 0;
        this.status.session = void 0;
        this.status.connections = 0;
        if (end.type === "shutdown")
          break;
        if (end.type === "fatal")
          throw end.error;
        if (end.type === "routes-changed") {
          this.emit({ type: "disconnected", reason: "routes changed" });
          attempt2 = 0;
          continue;
        }
        if (end.attached)
          attempt2 = 0;
        this.emit({ type: "disconnected", reason: end.error });
        const delay = backoff(attempt2);
        attempt2++;
        this.status.state = "reconnecting";
        this.status.lastError = end.error;
        this.emit({ type: "reconnecting", attempt: attempt2, delayMs: delay });
        await this.sleep(delay);
      }
      this.status.state = "stopped";
      this.emit({ type: "stopped" });
    } catch (error) {
      this.status.state = "stopped";
      this.status.lastError = error instanceof Error ? error.message : String(error);
      this.emit({ type: "stopped", error: this.status.lastError });
      throw error;
    }
  }
};
var Session = class {
  options;
  transport;
  routes;
  secureContext;
  hooks;
  socket;
  finish;
  channels = /* @__PURE__ */ new Map();
  drainWaiters = [];
  drainTimer;
  heartbeat;
  attachTimeout;
  lastReceived = Date.now();
  attached = false;
  constructor(options, transport, routes, secureContext, hooks) {
    this.options = options;
    this.transport = transport;
    this.routes = routes;
    this.secureContext = secureContext;
    this.hooks = hooks;
  }
  run() {
    return new Promise((resolve) => {
      this.finish = resolve;
      const url = new URL(`/api/tunnel/${encodeURIComponent(this.options.identity.id)}/connect`, this.options.api);
      url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
      let socket;
      try {
        socket = this.transport.webSocket(url, [bridge_protocol_exports.WEBSOCKET_SUBPROTOCOL], {
          "user-agent": USER_AGENT
        });
      } catch (error) {
        this.end({ type: "fatal", error: error instanceof Error ? error : new Error(String(error)) });
        return;
      }
      socket.binaryType = "arraybuffer";
      this.socket = socket;
      this.attachTimeout = setTimeout(() => this.end({ type: "retry", error: "bridge attach timed out", attached: false }), bridge_protocol_exports.BridgeTiming.CONNECT_TIMEOUT_MS);
      socket.addEventListener("open", () => {
        this.sendControl({
          type: "attach",
          token: this.options.identity.token,
          transport: "ws",
          routes: Object.keys(this.routes).sort(),
          client: { version: VERSION, max_conns: MAX_CONNS }
        });
      });
      socket.addEventListener("message", (event) => {
        this.lastReceived = Date.now();
        if (typeof event.data === "string")
          this.onControl(event.data);
        else
          this.onData(new Uint8Array(event.data));
      });
      socket.addEventListener("close", (event) => {
        const reason = `${event.code} ${event.reason}`.trim();
        this.end({ type: "retry", error: `bridge closed: ${reason}`, attached: this.attached });
      });
    });
  }
  end(end) {
    const finish = this.finish;
    if (!finish)
      return;
    this.finish = void 0;
    clearTimeout(this.attachTimeout);
    clearInterval(this.heartbeat);
    clearInterval(this.drainTimer);
    for (const waiter of this.drainWaiters.splice(0))
      waiter();
    for (const channel of [...this.channels.values()])
      channel.destroy("bridge disconnected");
    if (this.socket && this.socket.readyState <= WebSocket.OPEN)
      this.socket.close(1e3);
    finish(end);
  }
  onControl(text) {
    const decoded = bridge_protocol_exports.decodeServerMessage(text);
    if (Option2.isNone(decoded))
      return;
    const message = decoded.value;
    if (!this.attached) {
      if (message.type === "attached") {
        this.attached = true;
        clearTimeout(this.attachTimeout);
        const heartbeatMs = Math.max(message.heartbeat_ms, 1e3);
        const idleTimeoutMs = Math.max(message.idle_timeout_ms, 5e3);
        this.heartbeat = setInterval(() => {
          if (Date.now() - this.lastReceived > idleTimeoutMs) {
            this.end({ type: "retry", error: "bridge idle timeout", attached: true });
            return;
          }
          this.sendControl({ type: "ping", time_sent: Date.now() });
        }, heartbeatMs);
        this.hooks.attached(message.session);
        this.hooks.emit({ type: "connected", session: message.session, routes: [...message.routes] });
      } else if (message.type === "attach_error") {
        const conflict = message.code === bridge_protocol_exports.BridgeErrorCode.ROUTE_CONFLICT;
        if (conflict)
          this.hooks.emit({ type: "route-conflict", routes: Object.keys(this.routes).sort() });
        this.end(fatalAttachCodes.has(message.code) || conflict && this.options.onRouteConflict === "fail" ? { type: "fatal", error: new OpenTunnelAttachError(message.code) } : { type: "retry", error: `attach failed: ${message.code}`, attached: false });
      }
      return;
    }
    switch (message.type) {
      case "open":
        return this.open(message.conn, message.sni, message.peer);
      case "end":
        return this.channels.get(message.conn)?.endInbound();
      case "reset":
        return this.channels.get(message.conn)?.destroy(message.code, false);
      case "ping":
        return this.sendControl({ type: "pong", time_sent: message.time_sent });
      case "drain":
        return this.end({ type: "retry", error: `server draining: ${message.reason}`, attached: true });
    }
  }
  onData(frame) {
    const parsed = bridge_protocol_exports.parseDataFrame(frame);
    if (!parsed)
      return;
    this.channels.get(parsed.conn)?.push(parsed.payload);
  }
  open(conn, sni, peer) {
    const route = names_exports.routeForSni(sni, this.options.identity.hostname);
    const resolved = route === void 0 ? void 0 : this.hooks.route(route);
    if (route === void 0 || !resolved) {
      this.sendControl({ type: "reset", conn, code: bridge_protocol_exports.BridgeErrorCode.UNKNOWN_ROUTE });
      return;
    }
    if (this.channels.size >= MAX_CONNS) {
      this.sendControl({ type: "reset", conn, code: bridge_protocol_exports.BridgeErrorCode.TOO_MANY_CONNECTIONS });
      return;
    }
    const preamble = resolved.proxyProtocol === void 0 ? void 0 : proxy_protocol_exports.header(resolved.proxyProtocol, peer, sni);
    const channel = new Channel(conn, route, resolved.target, preamble, this.secureContext(), this);
    this.channels.set(conn, channel);
    this.hooks.connections(this.channels.size);
    this.hooks.emit({ type: "connection-opened", conn, route, peer });
  }
  /** Called by a channel once it has fully closed. */
  closed(channel, error) {
    if (this.channels.get(channel.conn) !== channel)
      return;
    this.channels.delete(channel.conn);
    this.hooks.connections(this.channels.size);
    this.hooks.emit({
      type: "connection-closed",
      conn: channel.conn,
      route: channel.route,
      ...error === void 0 ? {} : { error }
    });
  }
  sendControl(message) {
    if (this.socket?.readyState === WebSocket.OPEN)
      this.socket.send(JSON.stringify(message));
  }
  /** Sends data for a connection; `done` runs once the WebSocket can take more. */
  sendData(conn, data, done) {
    const socket = this.socket;
    if (!this.finish || socket?.readyState !== WebSocket.OPEN) {
      done(new Error("bridge closed"));
      return;
    }
    for (let offset = 0; offset < data.byteLength; offset += bridge_protocol_exports.DataFrame.MAX_PAYLOAD_SIZE) {
      const chunk = data.subarray(offset, offset + bridge_protocol_exports.DataFrame.MAX_PAYLOAD_SIZE);
      socket.send(bridge_protocol_exports.buildDataFrame(conn, chunk));
    }
    if (socket.bufferedAmount < HIGH_WATER_MARK) {
      done();
      return;
    }
    this.drainWaiters.push(() => done());
    this.drainTimer ??= setInterval(() => {
      if (this.socket && this.socket.bufferedAmount > LOW_WATER_MARK && this.finish)
        return;
      clearInterval(this.drainTimer);
      this.drainTimer = void 0;
      for (const waiter of this.drainWaiters.splice(0))
        waiter();
    }, 5);
  }
};
var Channel = class {
  conn;
  route;
  session;
  raw;
  tls;
  upstream;
  done = false;
  constructor(conn, route, target, preamble, secureContext, session) {
    this.conn = conn;
    this.route = route;
    this.session = session;
    this.raw = new Duplex({
      allowHalfOpen: true,
      read() {
      },
      write: (chunk, _encoding, callback) => session.sendData(conn, chunk, callback),
      final: (callback) => {
        session.sendControl({ type: "end", conn });
        callback();
      }
    });
    this.tls = new Tls.TLSSocket(this.raw, {
      isServer: true,
      secureContext
    });
    this.tls.on("secure", () => {
      const upstream = Net2.connect({ host: target.host, port: target.port, allowHalfOpen: true });
      this.upstream = upstream;
      upstream.setNoDelay(true);
      if (preamble)
        upstream.write(preamble);
      upstream.on("error", (error) => this.destroy(upstream.connecting ? bridge_protocol_exports.BridgeErrorCode.UPSTREAM_CONNECT_FAILED : bridge_protocol_exports.BridgeErrorCode.UPSTREAM_IO_ERROR, true, error.message));
      this.tls.pipe(upstream);
      upstream.pipe(this.tls);
    });
    this.tls.on("error", (error) => this.destroy(bridge_protocol_exports.BridgeErrorCode.UPSTREAM_IO_ERROR, true, error.message));
    this.tls.on("close", () => this.finish(void 0));
  }
  push(payload) {
    if (this.done)
      return;
    if (this.raw.readableLength > STALLED_CHANNEL_BYTES) {
      this.destroy(bridge_protocol_exports.BridgeErrorCode.UPSTREAM_IO_ERROR, true, "local connection stalled");
      return;
    }
    this.raw.push(payload);
  }
  endInbound() {
    if (!this.done)
      this.raw.push(null);
  }
  /** Aborts the connection, optionally telling the server. */
  destroy(code, notify = true, error = code) {
    if (this.done)
      return;
    if (notify)
      this.session.sendControl({ type: "reset", conn: this.conn, code });
    this.finish(error);
  }
  finish(error) {
    if (this.done)
      return;
    this.done = true;
    this.upstream?.destroy();
    this.tls.destroy();
    this.raw.destroy();
    this.session.closed(this, error);
  }
};

// ../../node_modules/@opentunnel/client/dist/effect/client.js
var profileName = (options) => options?.profile ?? "default";
var describeApiError = (cause) => {
  if (HttpClientError2.isHttpClientError(cause)) {
    const response = cause.response;
    if (!response)
      return cause.message;
    const message = api_retry_exports.statusMessage(response.status, "");
    return message.startsWith("HTTP ") ? message : `${message} (HTTP ${response.status})`;
  }
  if (typeof cause === "object" && cause !== null) {
    const { _tag, message } = cause;
    if (typeof _tag === "string" && typeof message === "string")
      return `${_tag}: ${message}`;
  }
  return cause instanceof Error ? cause.message : void 0;
};
var clientError = (message, cause) => {
  const detail = describeApiError(cause);
  return new OpenTunnelClientError({ message: detail ? `${message}: ${detail}` : message, cause });
};
var tunnelError = (message, cause) => {
  const detail = describeApiError(cause);
  return new OpenTunnelClientError({
    message: detail ? `${message}: ${detail}` : message,
    ...cause instanceof OpenTunnelAttachError ? { code: cause.code } : {},
    cause
  });
};
var isTransient = (cause) => HttpClientError2.isHttpClientError(cause) && (cause.reason._tag === "TransportError" || cause.response !== void 0 && api_retry_exports.retryableStatus(cause.response.status, "idempotent"));
var privateKeyPem = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (const byte of bytes)
    binary += String.fromCharCode(byte);
  const body = btoa(binary);
  return `-----BEGIN PRIVATE KEY-----
${body.match(/.{1,64}/g)?.join("\n") ?? body}
-----END PRIVATE KEY-----
`;
};
var transportFor = (proxy) => {
  try {
    return makeTransport(proxy);
  } catch (cause) {
    throw new OpenTunnelClientError({ message: cause instanceof Error ? cause.message : String(cause), cause });
  }
};
var OpenTunnelClient = class _OpenTunnelClient extends Context3.Service()("@opentunnel/client/OpenTunnelClient") {
  static layer(options = {}) {
    const storage = options.storage ?? xdg();
    const transport = transportFor(options.proxy);
    const apiOption = options.api ?? (process.env.OPENTUNNEL_API || "https://opentunnel.xyz");
    return Layer2.effect(_OpenTunnelClient, Effect3.gen(function* () {
      const api = yield* OpenTunnelApiClient;
      const apiUrl = new URL(apiOption);
      const get = Effect3.fn("OpenTunnelClient.tunnel.get")(function* (input) {
        return yield* storage.load(profileName(input));
      });
      const completePending = Effect3.fn("OpenTunnelClient.tunnel.completePending")(function* (options2) {
        const authorized = yield* api.authorized(tunnel_exports.Token.make(options2.pending.token));
        yield* Effect3.sync(() => options2.onProgress?.("requesting-certificate"));
        yield* authorized.tunnel["tunnel.bindCertificate"]({
          params: { id: tunnel_exports.ID.make(options2.pending.id) },
          payload: { csr: options2.pending.csr }
        }).pipe(
          // A resumed provision may already have an issuance in flight.
          Effect3.catchTag("CertificateInProgressError", () => Effect3.void),
          Effect3.mapError((cause) => clientError("Failed to start certificate issuance", cause))
        );
        const certificate = yield* Effect3.gen(function* () {
          while (true) {
            yield* Effect3.sync(() => options2.onProgress?.("waiting-certificate"));
            const value = yield* authorized.tunnel["tunnel.getCertificate"]({
              params: { id: tunnel_exports.ID.make(options2.pending.id) }
            }).pipe(Effect3.mapError((cause) => clientError("Failed to read certificate", cause)));
            if (value.state.type === "ready")
              return value.state;
            if (value.state.type === "failed") {
              return yield* new OpenTunnelClientError({
                message: `Certificate issuance failed: ${value.state.reason}`
              });
            }
            yield* Effect3.sleep("2 seconds");
          }
        });
        const identity = {
          id: options2.pending.id,
          hostname: options2.pending.hostname,
          token: options2.pending.token,
          privateKey: options2.pending.privateKey,
          certificate: certificate.certificate,
          chain: certificate.chain,
          certificateExpiry: new Date(certificate.expiry)
        };
        yield* Effect3.sync(() => options2.onProgress?.("saving-identity"));
        yield* storage.save(options2.profile, identity);
        yield* Effect3.sync(() => options2.onProgress?.("ready"));
        return identity;
      });
      const provision = Effect3.fn("OpenTunnelClient.tunnel.provision")(function* (options2) {
        yield* Effect3.sync(() => options2.onProgress?.("generating-key"));
        const keys = yield* Effect3.tryPromise({
          try: () => crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]),
          catch: (cause) => clientError("Failed to generate certificate key", cause)
        });
        yield* Effect3.sync(() => options2.onProgress?.("generating-csr"));
        const csr = yield* Effect3.tryPromise({
          try: () => certificateRequest(options2.hostname, keys),
          catch: (cause) => clientError("Failed to generate certificate request", cause)
        });
        const exported = yield* Effect3.tryPromise({
          try: () => crypto.subtle.exportKey("pkcs8", keys.privateKey),
          catch: (cause) => clientError("Failed to export certificate key", cause)
        });
        const pending2 = {
          id: String(options2.id),
          hostname: options2.hostname,
          token: options2.token,
          privateKey: privateKeyPem(exported),
          csr
        };
        yield* storage.savePending(options2.profile, pending2);
        return yield* completePending({
          profile: options2.profile,
          pending: pending2,
          onProgress: options2.onProgress
        });
      });
      const create2 = Effect3.fn("OpenTunnelClient.tunnel.create")(function* (input) {
        const profile = profileName(input);
        if (yield* storage.load(profile)) {
          return yield* new OpenTunnelClientError({
            message: `Profile '${profile}' already has a tunnel`
          });
        }
        const pending2 = yield* storage.loadPending(profile);
        if (pending2) {
          yield* Effect3.sync(() => input?.onProgress?.("resuming-certificate"));
          return yield* completePending({ profile, pending: pending2, onProgress: input?.onProgress });
        }
        yield* Effect3.sync(() => input?.onProgress?.("creating-tunnel"));
        const created = yield* api.client.tunnel["tunnel.create"]({
          payload: {}
        }).pipe(Effect3.mapError((cause) => clientError("Failed to create tunnel", cause)));
        return yield* provision({
          profile,
          id: created.tunnel.id,
          hostname: String(created.tunnel.hostname),
          token: created.token,
          onProgress: input?.onProgress
        });
      });
      const ensure = Effect3.fn("OpenTunnelClient.tunnel.ensure")(function* (input) {
        const existing = yield* get(input);
        if (!existing)
          return yield* create2(input);
        const progress = (stage) => Effect3.sync(() => input?.onProgress?.(stage));
        yield* progress("checking-certificate");
        const authorized = yield* api.authorized(tunnel_exports.Token.make(existing.token));
        const certificate = yield* authorized.tunnel["tunnel.getCertificate"]({
          params: { id: tunnel_exports.ID.make(existing.id) }
        }).pipe(
          // The API is unreachable even after retries: a certificate that has not expired still serves, and a
          // running tunnel checks for a renewed one itself.
          Effect3.catchIf((cause) => isTransient(cause) && existing.certificateExpiry.getTime() > Date.now(), () => Effect3.succeed(void 0)),
          Effect3.mapError((cause) => clientError("Failed to read certificate", cause))
        );
        if (!certificate) {
          yield* progress("ready");
          return existing;
        }
        const state = certificate.state;
        if (state.type === "ready" && state.certificate !== existing.certificate) {
          const renewed = {
            ...existing,
            certificate: state.certificate,
            chain: state.chain,
            certificateExpiry: new Date(state.expiry)
          };
          yield* progress("saving-identity");
          yield* storage.save(profileName(input), renewed);
          yield* progress("ready");
          return renewed;
        }
        if (state.type !== "failed") {
          yield* progress("ready");
          return existing;
        }
        return yield* provision({
          profile: profileName(input),
          id: tunnel_exports.ID.make(existing.id),
          hostname: existing.hostname,
          token: tunnel_exports.Token.make(existing.token),
          onProgress: input?.onProgress
        });
      });
      const pending = Effect3.fn("OpenTunnelClient.tunnel.pending")(function* (input) {
        const value = yield* storage.loadPending(profileName(input));
        return value ? { id: value.id, hostname: value.hostname } : void 0;
      });
      const resume = Effect3.fn("OpenTunnelClient.tunnel.resume")(function* (input) {
        const profile = profileName(input);
        const value = yield* storage.loadPending(profile);
        if (!value)
          return void 0;
        yield* Effect3.sync(() => input?.onProgress?.("resuming-certificate"));
        return yield* completePending({ profile, pending: value, onProgress: input?.onProgress });
      });
      const client = {
        profile: { list: storage.profiles },
        tunnel: {
          list: storage.list,
          get,
          pending,
          resume,
          create: create2,
          ensure,
          remove: Effect3.fn("OpenTunnelClient.tunnel.remove")(function* (input) {
            const profile = profileName(input);
            const identity = yield* storage.load(profile);
            if (!identity)
              return;
            const authorized = yield* api.authorized(tunnel_exports.Token.make(identity.token));
            yield* authorized.tunnel["tunnel.remove"]({
              params: { id: tunnel_exports.ID.make(identity.id) }
            }).pipe(Effect3.mapError((cause) => clientError("Failed to remove tunnel", cause)));
            yield* storage.remove(profile);
          }),
          connect: Effect3.fn("OpenTunnelClient.tunnel.connect")(function* (input) {
            yield* Effect3.try({
              try: () => validateRoutes(input.routes),
              catch: (cause) => clientError(cause instanceof Error ? cause.message : "Invalid routes", cause)
            });
            const identity = yield* ensure({ profile: input.profile });
            const events = yield* Queue.unbounded();
            const tunnel = yield* Effect3.acquireRelease(Effect3.sync(() => new Tunnel({
              api: apiUrl,
              identity,
              routes: input.routes,
              onRouteConflict: input.onRouteConflict,
              transport,
              onEvent: (event) => {
                input.onEvent?.(event);
                Queue.offerUnsafe(events, event);
                if (event.type === "stopped")
                  Queue.endUnsafe(events);
              },
              onRenewed: (renewed) => {
                Effect3.runFork(storage.save(profileName(input), renewed).pipe(Effect3.ignore));
              }
            })), (tunnel2) => Effect3.promise(() => tunnel2.close()).pipe(Effect3.andThen(Queue.end(events))));
            yield* Effect3.tryPromise({
              try: () => tunnel.ready,
              catch: (cause) => tunnelError("Failed to connect tunnel", cause)
            }).pipe(
              // Stop attaching now rather than when the caller's scope closes.
              Effect3.onInterrupt(() => Effect3.promise(() => tunnel.close()))
            );
            return {
              tunnel: identity,
              events: Stream.fromQueue(events),
              status: Effect3.sync(() => tunnel.getStatus()),
              urls: Effect3.sync(() => tunnel.getUrls()),
              setRoutes: (routes) => Effect3.try({
                try: () => tunnel.setRoutes(routes),
                catch: (cause) => clientError(cause instanceof Error ? cause.message : "Invalid routes", cause)
              }),
              closed: Effect3.tryPromise({
                try: () => tunnel.closed,
                catch: (cause) => tunnelError("Tunnel stopped", cause)
              }),
              close: Effect3.promise(() => tunnel.close())
            };
          })
        }
      };
      return client;
    })).pipe(Layer2.provide(OpenTunnelApiClient.layer({
      api: apiOption,
      ...transport.fetch ? { fetch: transport.fetch } : {}
    })));
  }
};

// ../../node_modules/@opentunnel/client/dist/promise/storage.js
import { Effect as Effect4 } from "effect";
var EffectStorageSymbol = Symbol.for("@opentunnel/client/EffectStorage");
var attempt = (message, run) => Effect4.tryPromise({
  try: run,
  catch: (cause) => new OpenTunnelStorageError({ message, cause })
});
function toEffectStorage(storage) {
  if (EffectStorageSymbol in storage)
    return storage[EffectStorageSymbol];
  return {
    profiles: () => attempt("Failed to list profiles", () => storage.profiles()),
    load: (profile) => attempt(`Failed to load tunnel identity for ${profile}`, () => storage.load(profile)),
    save: (profile, tunnel) => attempt(`Failed to save tunnel identity for ${profile}`, () => storage.save(profile, tunnel)),
    loadPending: (profile) => attempt(`Failed to load pending tunnel identity for ${profile}`, () => storage.loadPending(profile)),
    savePending: (profile, tunnel) => attempt(`Failed to save pending tunnel identity for ${profile}`, () => storage.savePending(profile, tunnel)),
    remove: (profile) => attempt(`Failed to remove tunnel identity for ${profile}`, () => storage.remove(profile)),
    list: () => attempt("Failed to list tunnels", () => storage.list())
  };
}

// ../../node_modules/@opentunnel/client/dist/promise/client.js
function create(options = {}) {
  const effectOptions = {
    api: options.api,
    ...options.proxy === void 0 ? {} : { proxy: options.proxy },
    ...options.store ? { storage: toEffectStorage(options.store) } : {}
  };
  const runtime2 = ManagedRuntime.make(OpenTunnelClient.layer(effectOptions));
  const withClient = (f) => runtime2.runPromise(Effect5.flatMap(OpenTunnelClient, f));
  return {
    profile: { list: () => withClient((client) => client.profile.list()) },
    tunnel: {
      list: () => withClient((client) => client.tunnel.list()),
      get: (input) => withClient((client) => client.tunnel.get(input)),
      pending: (input) => withClient((client) => client.tunnel.pending(input)),
      resume: (input) => withClient((client) => client.tunnel.resume(input)),
      create: (input) => withClient((client) => client.tunnel.create(input)),
      ensure: (input) => withClient((client) => client.tunnel.ensure(input)),
      remove: (input) => withClient((client) => client.tunnel.remove(input)),
      connect: async (input) => {
        const signal = input.signal;
        signal?.throwIfAborted();
        const scope = await runtime2.runPromise(Scope.make());
        const closeScope = () => runtime2.runPromise(Scope.close(scope, Exit.void));
        const connection = await runtime2.runPromise(Effect5.flatMap(OpenTunnelClient, (client) => client.tunnel.connect(input)).pipe(Effect5.provideService(Scope.Scope, scope)), signal ? { signal } : void 0).catch(async (error) => {
          await closeScope();
          if (signal?.aborted)
            throw signal.reason;
          throw error;
        });
        const close = () => runtime2.runPromise(connection.close).finally(closeScope);
        if (signal?.aborted) {
          await close();
          throw signal.reason;
        }
        signal?.addEventListener("abort", () => void close(), { once: true });
        return {
          tunnel: connection.tunnel,
          events: Stream2.toAsyncIterable(connection.events),
          status: () => runtime2.runSync(connection.status),
          get urls() {
            return runtime2.runSync(connection.urls);
          },
          setRoutes: (routes) => runtime2.runPromise(connection.setRoutes(routes)),
          closed: runtime2.runPromise(connection.closed).finally(closeScope),
          close
        };
      }
    },
    dispose: () => runtime2.dispose()
  };
}

// src/preview.ts
function isLoopbackHost(host) {
  const value = host.toLowerCase();
  return value === "localhost" || value === "127.0.0.1" || value === "0.0.0.0" || value === "::1" || value === "[::1]";
}
function parseTarget2(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const port = url.port ? Number(url.port) : url.protocol === "https:" ? 443 : 80;
    if (!Number.isFinite(port) || port <= 0 || port > 65535) return null;
    const host = isLoopbackHost(url.hostname) ? "127.0.0.1" : url.hostname;
    return { host, port };
  } catch {
    return null;
  }
}
function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] ?? ch);
}
var BROWSER_UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
function startPreviewProxy(targetHost, targetPort, getPublicOrigin) {
  const localHostHeader = `localhost:${targetPort}`;
  const localOrigin = `http://localhost:${targetPort}`;
  const rewriteFromPublic = (value) => {
    if (!value) return value;
    const pub = getPublicOrigin();
    if (pub && value.startsWith(pub)) return localOrigin + value.slice(pub.length);
    return value;
  };
  const forwardedHeaders = (raw) => {
    const out = {};
    for (const [key, value] of Object.entries(raw)) {
      if (value === void 0) continue;
      if (key === "host") {
        out.host = localHostHeader;
        continue;
      }
      if (key === "origin" || key === "referer") {
        const text = Array.isArray(value) ? value[0] : value;
        out[key] = rewriteFromPublic(text) ?? value;
        continue;
      }
      out[key] = value;
    }
    if (!out.host) out.host = localHostHeader;
    return out;
  };
  const server = http.createServer((req, res) => {
    const headers = forwardedHeaders(req.headers);
    const upstream = http.request(
      { host: targetHost, port: targetPort, method: req.method, path: req.url, headers },
      (up) => {
        const out = {};
        for (const [key, value] of Object.entries(up.headers)) {
          if (value === void 0) continue;
          const lower = key.toLowerCase();
          if (lower === "x-frame-options" || lower === "content-security-policy" || lower === "content-security-policy-report-only") continue;
          if (lower === "location" && typeof value === "string") {
            try {
              const parsed = new URL(value);
              if (isLoopbackHost(parsed.hostname) && Number(parsed.port || (parsed.protocol === "https:" ? 443 : 80)) === targetPort) {
                const pub = getPublicOrigin();
                out[key] = pub ? pub + parsed.pathname + parsed.search + parsed.hash : value;
                continue;
              }
            } catch {
            }
          }
          out[key] = value;
        }
        res.writeHead(up.statusCode || 502, out);
        up.pipe(res);
      }
    );
    upstream.on("error", (error) => {
      if (!res.headersSent) res.writeHead(502, { "content-type": "text/html; charset=utf-8" });
      res.end(
        `<html><body style="font-family:system-ui,sans-serif;padding:24px;line-height:1.5"><h3>Preview can't reach the dev server</h3><p>${escapeHtml(String(error?.message ?? error))}</p><p>Is it still running on port ${targetPort}?</p></body></html>`
      );
    });
    req.on("aborted", () => upstream.destroy());
    req.pipe(upstream);
  });
  server.on("upgrade", (req, socket, head) => {
    const upstream = net.connect(targetPort, targetHost, () => {
      const headers = forwardedHeaders(req.headers);
      let raw = `${req.method || "GET"} ${req.url || "/"} HTTP/${req.httpVersion}\r
`;
      for (const [key, value] of Object.entries(headers)) {
        if (Array.isArray(value)) for (const item of value) raw += `${key}: ${item}\r
`;
        else raw += `${key}: ${value}\r
`;
      }
      raw += "\r\n";
      upstream.write(raw);
      if (head && head.length > 0) upstream.write(head);
      upstream.pipe(socket);
      socket.pipe(upstream);
    });
    const destroy = () => {
      upstream.destroy();
      socket.destroy();
    };
    upstream.on("error", destroy);
    socket.on("error", destroy);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address2 = server.address();
      if (!address2 || typeof address2 === "string") {
        server.close();
        reject(new Error("Could not allocate a preview proxy port"));
        return;
      }
      resolve({ server, port: address2.port });
    });
  });
}
async function probeTunnel(tunnelUrl) {
  for (let attempt2 = 0; attempt2 < 3; attempt2++) {
    try {
      const res = await fetch(tunnelUrl, {
        redirect: "manual",
        signal: AbortSignal.timeout(6e3),
        headers: { "user-agent": BROWSER_UA, accept: "text/html,application/xhtml+xml,*/*;q=0.8" }
      });
      const text = res.status >= 400 ? (await res.text()).slice(0, 4e3) : "";
      if (res.status >= 200 && res.status < 400) return { ok: true, status: res.status };
      if (/blocked request|host.*not allowed|allowedHosts/i.test(text)) return { ok: false, blockedHost: true, status: res.status };
      return { ok: true, status: res.status };
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
  }
  return { ok: false };
}
var PreviewTunnels = class {
  enabled;
  profile;
  debug;
  client = null;
  clientChecked = false;
  unavailable = false;
  lastFailureAt = 0;
  active = /* @__PURE__ */ new Map();
  pending = /* @__PURE__ */ new Map();
  constructor(options) {
    this.enabled = options.enabled;
    this.profile = options.profile || process.env.OPENTUNNEL_PROFILE || "default";
    this.debug = options.debug ?? (() => {
    });
  }
  get isEnabled() {
    return this.enabled && !this.unavailable;
  }
  async ensureClient() {
    if (!this.enabled || this.unavailable) return null;
    if (this.client) return this.client;
    if (this.clientChecked) return this.client;
    this.clientChecked = true;
    try {
      const client = create();
      this.client = client;
      const identity = await client.tunnel.get({ profile: this.profile });
      if (!identity) {
        this.debug("no existing OpenTunnel identity for profile", this.profile);
        this.unavailable = true;
        return null;
      }
      return client;
    } catch (error) {
      this.debug("OpenTunnel client unavailable", String(error));
      this.unavailable = true;
      return null;
    }
  }
  /** Currently active public URL for this session's target, if any. */
  activeUrl(sessionID, targetUrl) {
    const entry = this.active.get(sessionID);
    return entry && entry.targetUrl === targetUrl ? entry.tunnelUrl : null;
  }
  /** Path of the live preview if a tunnel failed because the dev server rejected the tunnel host. */
  lastError(sessionID) {
    return this.errors.get(sessionID) ?? "";
  }
  errors = /* @__PURE__ */ new Map();
  /** Attach (or reuse) a public HTTPS route for this session's preview target. Resolves null on failure. */
  async ensure(sessionID, targetUrl) {
    if (!this.enabled) return null;
    const existing = this.active.get(sessionID);
    if (existing && existing.targetUrl === targetUrl) return existing.tunnelUrl;
    if (existing) await this.close(sessionID);
    const inFlight = this.pending.get(sessionID);
    if (inFlight && inFlight.targetUrl === targetUrl) return inFlight.promise;
    if (Date.now() - this.lastFailureAt < 15e3) return null;
    const promise = this.connectSession(sessionID, targetUrl).finally(() => {
      const current = this.pending.get(sessionID);
      if (current && current.promise === promise) this.pending.delete(sessionID);
    });
    this.pending.set(sessionID, { targetUrl, promise });
    return promise;
  }
  async connectSession(sessionID, targetUrl) {
    this.errors.delete(sessionID);
    const client = await this.ensureClient();
    if (!client) return null;
    const target = parseTarget2(targetUrl);
    if (!target) return null;
    let publicOrigin = "";
    let proxy = null;
    let connection = null;
    const route = `pv${crypto2.randomBytes(6).toString("hex")}`;
    try {
      proxy = await startPreviewProxy(target.host, target.port, () => publicOrigin);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9e3);
      try {
        connection = await client.tunnel.connect({
          profile: this.profile,
          routes: { [route]: `127.0.0.1:${proxy.port}` },
          onRouteConflict: "fail",
          signal: controller.signal
        });
      } finally {
        clearTimeout(timer);
      }
      const tunnelUrl = connection.urls[route];
      if (!tunnelUrl) throw new Error("tunnel route URL missing");
      publicOrigin = new URL(tunnelUrl).origin;
      const probe = await probeTunnel(tunnelUrl);
      if (probe.blockedHost) {
        this.errors.set(sessionID, "blocked-host");
        throw new Error("dev server rejected the tunnel host");
      }
      if (!probe.ok) throw new Error("tunnel URL did not answer");
      const entry = {
        targetUrl,
        tunnelUrl,
        proxy: proxy.server,
        proxyPort: proxy.port,
        connection,
        route
      };
      this.active.delete(sessionID);
      this.active.set(sessionID, entry);
      while (this.active.size > 6) {
        const oldest = this.active.keys().next().value;
        if (!oldest || oldest === sessionID) break;
        await this.close(oldest);
      }
      this.debug("tunnel preview ready", sessionID, tunnelUrl);
      return tunnelUrl;
    } catch (error) {
      this.debug("tunnel preview failed", String(error));
      this.lastFailureAt = Date.now();
      try {
        if (connection) await connection.close();
      } catch {
      }
      try {
        proxy?.server.close();
      } catch {
      }
      return null;
    }
  }
  async close(sessionID) {
    this.errors.delete(sessionID);
    const entry = this.active.get(sessionID);
    if (!entry) return;
    this.active.delete(sessionID);
    try {
      await entry.connection.close();
    } catch {
    }
    try {
      entry.proxy.close();
    } catch {
    }
    try {
      entry.proxy.closeAllConnections?.();
    } catch {
    }
  }
  async dispose() {
    await Promise.all([...this.active.keys()].map((key) => this.close(key)));
    try {
      await this.client?.dispose();
    } catch {
    }
    this.client = null;
  }
};

// src/util.ts
import crypto3 from "node:crypto";
import path2 from "node:path";
function toPosix(p) {
  return p.replace(/\\/g, "/");
}
var CASE_INSENSITIVE_FS = process.platform === "win32";
function dirKey(dir) {
  const posix = toPosix(dir).replace(/\/+$/, "");
  return CASE_INSENSITIVE_FS ? posix.toLowerCase() : posix;
}
function samePath(a, b) {
  return dirKey(a) === dirKey(b);
}
function sha1(s) {
  return crypto3.createHash("sha1").update(s).digest("hex");
}
function fileId(directory, relPath) {
  return sha1(`${dirKey(directory)}\0${relPath}`).slice(0, 16);
}
var EXT_KINDS = {
  pdf: "pdf",
  doc: "doc",
  docx: "doc",
  odt: "doc",
  rtf: "doc",
  xls: "sheet",
  xlsx: "sheet",
  ods: "sheet",
  csv: "sheet",
  tsv: "sheet",
  ppt: "slides",
  pptx: "slides",
  odp: "slides",
  key: "slides",
  png: "image",
  jpg: "image",
  jpeg: "image",
  gif: "image",
  webp: "image",
  svg: "image",
  bmp: "image",
  avif: "image",
  ico: "image",
  heic: "image",
  mp4: "video",
  mov: "video",
  webm: "video",
  mkv: "video",
  avi: "video",
  m4v: "video",
  mp3: "audio",
  wav: "audio",
  m4a: "audio",
  ogg: "audio",
  flac: "audio",
  aac: "audio",
  zip: "archive",
  rar: "archive",
  "7z": "archive",
  tar: "archive",
  gz: "archive",
  tgz: "archive",
  bz2: "archive",
  xz: "archive",
  html: "html",
  htm: "html",
  md: "text",
  markdown: "text",
  txt: "text",
  log: "text",
  json: "text",
  yaml: "text",
  yml: "text",
  xml: "text",
  toml: "text",
  ini: "text",
  env: "text",
  tex: "text",
  ts: "code",
  tsx: "code",
  js: "code",
  jsx: "code",
  mjs: "code",
  cjs: "code",
  py: "code",
  java: "code",
  c: "code",
  h: "code",
  cpp: "code",
  hpp: "code",
  cs: "code",
  go: "code",
  rs: "code",
  rb: "code",
  php: "code",
  sh: "code",
  bash: "code",
  ps1: "code",
  bat: "code",
  css: "code",
  scss: "code",
  less: "code",
  sql: "code",
  kt: "code",
  swift: "code",
  dart: "code",
  lua: "code",
  r: "code",
  vue: "code",
  svelte: "code"
};
function kindOf(name) {
  const ext = path2.extname(name).slice(1).toLowerCase();
  return EXT_KINDS[ext] ?? "other";
}
function resolveInDirectory(directory, input) {
  const trimmed = String(input ?? "").trim();
  if (!trimmed) return null;
  const raw = path2.sep === "/" ? trimmed.replace(/\\/g, "/") : trimmed;
  const abs = path2.isAbsolute(raw) ? path2.resolve(raw) : path2.resolve(directory, raw);
  const rel = path2.relative(directory, abs);
  if (!rel || rel.startsWith("..") || path2.isAbsolute(rel)) return null;
  const posix = toPosix(rel);
  if (posix === "." || posix.split("/").includes("..")) return null;
  return { rel: posix, abs };
}
function humanList(names, max = 3) {
  const unique = [...new Set(names.filter(Boolean))];
  if (unique.length <= max) return unique.join(", ");
  return `${unique.slice(0, max).join(", ")} +${unique.length - max} more`;
}
var HOSTED_PWA_URL = "https://bhairabmahanta.github.io/opencode-pocket/";
function normalizeOptions(raw) {
  const o = raw ?? {};
  const defaults = {
    pwaUrl: HOSTED_PWA_URL,
    webPush: true,
    nativePush: true,
    tunnelPreview: true,
    notify: "changes",
    maxDeliverables: 300,
    maxChanges: 500
  };
  let pwaUrl = HOSTED_PWA_URL;
  if (typeof o.pwaUrl === "string" && o.pwaUrl.trim()) {
    pwaUrl = o.pwaUrl.trim();
    if (!/^https?:\/\//i.test(pwaUrl)) pwaUrl = `https://${pwaUrl}`;
    if (!pwaUrl.endsWith("/")) pwaUrl += "/";
  } else if (typeof o.pwaUrl === "string" && o.pwaUrl.trim() === "") {
    pwaUrl = null;
  }
  const notify = o.notify === "always" || o.notify === "off" ? o.notify : "changes";
  return {
    pwaUrl,
    webPush: typeof o.webPush === "boolean" ? o.webPush : defaults.webPush,
    nativePush: typeof o.nativePush === "boolean" ? o.nativePush : defaults.nativePush,
    tunnelPreview: typeof o.tunnelPreview === "boolean" ? o.tunnelPreview : defaults.tunnelPreview,
    notify,
    maxDeliverables: typeof o.maxDeliverables === "number" && o.maxDeliverables > 0 ? Math.floor(o.maxDeliverables) : defaults.maxDeliverables,
    maxChanges: typeof o.maxChanges === "number" && o.maxChanges > 0 ? Math.floor(o.maxChanges) : defaults.maxChanges
  };
}
function normalizePreviewUrl(raw) {
  let value = String(raw ?? "").trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(value) && !/^[\w.-]+:\d/.test(value)) return null;
    value = `http://${value}`;
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}
var DENY_WIN_TOP = [
  /^\$recycle\.?bin(\/|$)/,
  /^system volume information(\/|$)/,
  /^windows(\/|$)/,
  /^program files( \(x86\))?(\/|$)/,
  /^programdata(\/|$)/,
  /^recovery(\/|$)/,
  /^perflogs(\/|$)/,
  /^documents and settings(\/|$)/
];
var DENY_POSIX_TOP = /* @__PURE__ */ new Set([
  "etc",
  "bin",
  "sbin",
  "usr",
  "boot",
  "dev",
  "proc",
  "sys",
  "run",
  "root",
  "snap",
  "lost+found",
  "lib",
  "lib32",
  "lib64",
  "libx32",
  "private",
  "system",
  "library",
  "applications"
]);
var DENY_SEGMENTS = /* @__PURE__ */ new Set([
  ".opencode-pocket",
  ".playwright-mcp",
  ".ssh",
  ".gnupg",
  ".aws",
  ".kube",
  ".password-store"
]);
function hasSegmentSequence(segs, seq) {
  outer: for (let i = 0; i + seq.length <= segs.length; i++) {
    for (let j = 0; j < seq.length; j++) if (segs[i + j] !== seq[j]) continue outer;
    return true;
  }
  return false;
}
function isSafeProjectDirectory(dir) {
  if (!dir) return false;
  const raw = toPosix(dir.trim());
  if (!raw || raw.startsWith("//")) return false;
  const win = /^[a-zA-Z]:\//.test(raw);
  if (!win && !raw.startsWith("/")) return false;
  let p = raw.replace(/\/+$/g, "");
  if (/^[a-zA-Z]:$/.test(p)) p += "/";
  if (!p) p = "/";
  const lower = p.toLowerCase();
  if (win) {
    if (/^[a-z]:\/$/.test(lower)) return false;
    const rest = lower.slice(3);
    if (!rest) return false;
    for (const re of DENY_WIN_TOP) if (re.test(rest)) return false;
    if (/^users\/[^/]+\/?$/.test(rest)) return false;
    if (/^users\/[^/]+\/appdata(\/|$)/.test(rest)) return false;
    if (/(^|\/)\.config\/opencode(\/|$)/.test(rest)) return false;
    if (/(^|\/)\.local\/(share|state)\/opencode(\/|$)/.test(rest)) return false;
    if (/(^|\/)\.cache\/opencode(\/|$)/.test(rest)) return false;
    if (rest.split("/").some((seg) => DENY_SEGMENTS.has(seg))) return false;
    return true;
  }
  if (p === "/") return false;
  const segs = p.split("/").filter(Boolean).map((seg) => seg.toLowerCase());
  if (segs.length === 0) return false;
  for (const seq of [[".config", "opencode"], [".local", "share", "opencode"], [".local", "state", "opencode"], [".cache", "opencode"]]) {
    if (hasSegmentSequence(segs, seq)) return false;
  }
  if (segs.some((seg) => DENY_SEGMENTS.has(seg))) return false;
  const top = segs[0];
  if (top === "run") return segs[1] === "media" && segs.length >= 5;
  if (DENY_POSIX_TOP.has(top)) return false;
  if (top === "home" || top === "users") return segs.length >= 3;
  if (top === "var") return segs[1] === "www" && segs.length >= 3;
  if (top === "opt" || top === "srv" || top === "tmp") return segs.length >= 2;
  if (top === "mnt") {
    if (segs.length <= 2) return false;
    if (/^[a-z]$/.test(segs[1])) {
      const rest = segs.slice(2).join("/");
      for (const re of DENY_WIN_TOP) if (re.test(rest)) return false;
      if (/^users\/[^/]+\/?$/.test(rest)) return false;
    }
    return true;
  }
  if (top === "media") return segs.length >= 4;
  return true;
}
function safeRelativePath(input) {
  if (!input) return null;
  const s = toPosix(String(input)).trim();
  if (!s || s.startsWith("/") || /^[a-zA-Z]:/.test(s)) return null;
  const parts = [];
  for (const seg of s.split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === ".." || seg.includes("\0")) return null;
    if (seg === ".git" || seg === ".opencode-pocket" || seg === ".playwright-mcp") return null;
    if (process.platform === "win32" && /[<>:"|?*]/.test(seg)) return null;
    if (process.platform === "win32" && /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(seg)) return null;
    parts.push(seg);
  }
  return parts.length > 0 ? parts.join("/") : null;
}
function fileDeepLink(pwaUrl, params) {
  if (!pwaUrl) return null;
  const q = new URLSearchParams();
  q.set("dir", params.directory);
  q.set("path", params.path);
  if (params.sessionID) q.set("session", params.sessionID);
  return `${pwaUrl}#/file?${q.toString()}`;
}
function chatDeepLink(pwaUrl, sessionID) {
  if (!pwaUrl) return null;
  return `${pwaUrl}#/chat/${encodeURIComponent(sessionID)}`;
}
function chatListDeepLink(pwaUrl) {
  if (!pwaUrl) return null;
  return `${pwaUrl}#/chat`;
}

// src/index.ts
var VERSION2 = "0.5.1";
var POCKET_INSTRUCTIONS = "OpenCode Pocket is installed for this workspace. When you create or update a deliverable the user may want on their phone (PDF, Word, Excel, PowerPoint, image, archive, report, data export, or any generated document), call the pocket_share tool with the workspace-relative file paths before you finish, and include the returned links in your reply so they are tappable on the phone. Do not call pocket_share for ordinary source-code edits. When you build or work on a website or web app and a dev server is running (or you open a page for the user to see), call the pocket.preview tool with its URL (for example http://localhost:5173) so the user gets a Live button in Pocket. Prefer binding dev servers to 0.0.0.0 (for example add --host) so the user's phone can reach the preview on the local network.";
function lanAddresses() {
  const out = [];
  for (const entries of Object.values(os2.networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal && entry.address) out.push(entry.address);
    }
  }
  return [...new Set(out)];
}
function compact(value) {
  const record = value;
  for (const key of Object.keys(record)) {
    if (record[key] === void 0) delete record[key];
  }
  return value;
}
function sortedDeliverables(state) {
  return Object.values(state.deliverables).sort((a, b) => b.updatedAt - a.updatedAt);
}
function extractToolPaths(tool, input) {
  const value = input ?? {};
  const out = [];
  if (tool === "write" || tool === "edit" || tool === "generate_image") {
    for (const key of ["path", "filePath", "file_path"]) {
      if (typeof value[key] === "string") out.push(value[key]);
    }
  }
  if ((tool === "patch" || tool === "apply_patch") && typeof value.patchText === "string") {
    for (const line of value.patchText.split(/\r?\n/)) {
      const match = /^\*\*\* (?:Add File|Update File|Move to):\s*(.+)$/.exec(line.trim());
      if (match?.[1]) out.push(match[1].trim());
    }
  }
  return out;
}
var IGNORED_DIRS = /* @__PURE__ */ new Set([
  "node_modules",
  ".git",
  "dist",
  ".next",
  ".nuxt",
  ".svelte-kit",
  ".astro",
  ".turbo",
  ".cache",
  "coverage",
  "__pycache__",
  ".venv",
  "venv",
  "env",
  "target",
  "vendor",
  ".opencode-pocket",
  ".playwright-mcp"
]);
async function scanRecentFiles(root, since, limit = 120) {
  const results = [];
  const stack = [{ dir: root, rel: "", depth: 0 }];
  while (stack.length > 0 && results.length < limit) {
    const current = stack.pop();
    let entries;
    try {
      entries = await fs2.readdir(current.dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (results.length >= limit) break;
      const entryRel = current.rel ? `${current.rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (current.depth < 6 && !IGNORED_DIRS.has(entry.name) && !entry.name.startsWith(".git")) {
          stack.push({ dir: path3.join(current.dir, entry.name), rel: entryRel, depth: current.depth + 1 });
        }
        continue;
      }
      if (!entry.isFile()) continue;
      try {
        const stat = await fs2.stat(path3.join(current.dir, entry.name));
        if (stat.mtimeMs >= since) results.push(entryRel);
      } catch {
      }
    }
  }
  return results;
}
var index_default = Plugin.define({
  id: "opencode-pocket",
  async setup(ctx) {
    const options = normalizeOptions(ctx.options);
    const locationDir = ctx.location.directory;
    const pending = /* @__PURE__ */ new Map();
    const toolNames = /* @__PURE__ */ new Map();
    const activeByDir = /* @__PURE__ */ new Map();
    const turnStarts = /* @__PURE__ */ new Map();
    const sessionOwners = /* @__PURE__ */ new Map();
    const titleCache = /* @__PURE__ */ new Map();
    const debug = (...args) => {
      if (process.env.OPENCODE_POCKET_DEBUG === "1") console.error("[opencode-pocket]", ...args);
    };
    const previewTunnels = new PreviewTunnels({ enabled: options.tunnelPreview !== false, debug });
    async function safeDirectoryRoot(directory) {
      if (!isSafeProjectDirectory(directory)) return { error: "unsafe-directory" };
      const root = path3.resolve(directory.trim());
      try {
        const stat = await fs2.stat(root);
        if (!stat.isDirectory()) return { error: "not-a-directory" };
      } catch {
        return { error: "directory-not-found" };
      }
      return { root };
    }
    function insideRoot(realRoot, candidate) {
      const relReal = path3.relative(realRoot, candidate);
      return !!relReal && !relReal.startsWith("..") && !path3.isAbsolute(relReal);
    }
    async function parentStaysInside(root, relParent) {
      const realRoot = await fs2.realpath(root).catch(() => null);
      if (!realRoot) return false;
      let current = root;
      for (const seg of relParent.split("/").filter(Boolean)) {
        current = path3.join(current, seg);
        try {
          const stat = await fs2.lstat(current);
          const real = await fs2.realpath(current);
          if (real !== realRoot && !insideRoot(realRoot, real)) return false;
          if (!stat.isDirectory() && !stat.isSymbolicLink()) return false;
        } catch (error) {
          if (error?.code === "ENOENT") return true;
          return false;
        }
      }
      return true;
    }
    if (options.webPush) {
      await mutateState((state) => {
        if (!state.vapid) state.vapid = generateVapid();
      });
    }
    let emitUpdated = () => {
    };
    let lastSendableSession;
    async function getSessionInfo(sessionID) {
      if (!sessionID) return {};
      const cached = titleCache.get(sessionID);
      if (cached && Date.now() - cached.at < 3e4) {
        const owner = sessionOwners.get(sessionID);
        return { title: cached.title, directory: owner?.directory };
      }
      try {
        const info = await ctx.session.get({ sessionID });
        const title = typeof info?.title === "string" && info.title.trim() ? info.title.trim() : void 0;
        const directory = typeof info?.location?.directory === "string" ? info.location.directory : void 0;
        titleCache.set(sessionID, { title, at: Date.now() });
        sessionOwners.set(sessionID, { directory, at: Date.now() });
        return { title, directory };
      } catch {
        return {};
      }
    }
    async function getSessionTitle(sessionID) {
      return (await getSessionInfo(sessionID)).title;
    }
    async function ownsSession(sessionID) {
      if (!sessionID) return false;
      const cached = sessionOwners.get(sessionID);
      if (cached && Date.now() - cached.at < 6e4) {
        return !!cached.directory && samePath(cached.directory, locationDir);
      }
      const info = await getSessionInfo(sessionID);
      if (info.directory) return samePath(info.directory, locationDir);
      return true;
    }
    async function shareFiles(params) {
      const directory = params.directory;
      const sessionID = params.sessionID;
      const sessionTitle = await getSessionTitle(sessionID);
      const at = Date.now();
      const resolved = [];
      for (const candidate of params.paths) {
        const hit = resolveInDirectory(directory, candidate);
        if (!hit) continue;
        try {
          const stat = await fs2.stat(hit.abs);
          if (!stat.isFile()) continue;
          resolved.push({ rel: hit.rel, abs: hit.abs, size: stat.size, mtime: Math.round(stat.mtimeMs) });
        } catch {
        }
      }
      if (resolved.length === 0) return { items: [], urls: [] };
      const items = await mutateState((state) => {
        const collected = [];
        for (const file of resolved) {
          const id = fileId(directory, file.rel);
          const existing = state.deliverables[id];
          const name = path3.posix.basename(file.rel);
          const origin = params.origin === "agent" ? "agent" : existing?.origin ?? "auto";
          const item = compact({
            ...existing ?? {},
            id,
            path: file.rel,
            directory,
            name,
            kind: kindOf(name),
            origin,
            title: params.title ?? existing?.title,
            note: params.note ?? existing?.note,
            sessionID: sessionID ?? existing?.sessionID,
            sessionTitle: sessionTitle ?? existing?.sessionTitle,
            size: file.size,
            mtime: file.mtime,
            createdAt: existing?.createdAt ?? at,
            updatedAt: at,
            sharedAt: at
          });
          state.deliverables[id] = item;
          collected.push(item);
        }
        trimState(state, options.maxDeliverables, options.maxChanges);
        return collected;
      });
      const urls = [];
      for (const item of items) {
        const url = fileDeepLink(options.pwaUrl, {
          directory: item.directory,
          path: item.path,
          sessionID: item.sessionID
        });
        if (url) urls.push(url);
      }
      emitUpdated("share");
      return { items, urls };
    }
    async function notifyTurn(sessionID, files, outcome) {
      if (options.notify === "off") return;
      const plainDone = outcome === "succeeded" && options.notify === "changes";
      if (files.length === 0 && plainDone) return;
      const sessionTitle = await getSessionTitle(sessionID) ?? "OpenCode Pocket";
      const body = files.length > 0 ? `${files.length} file${files.length === 1 ? "" : "s"} changed: ${humanList(files.map((f) => f.name), 3)}` : outcome === "failed" ? "Prompt failed" : outcome === "interrupted" ? "Prompt stopped" : "Prompt finished";
      const url = chatDeepLink(options.pwaUrl, sessionID) ?? options.pwaUrl ?? void 0;
      const title = sessionTitle.length > 80 ? `${sessionTitle.slice(0, 77)}\u2026` : sessionTitle;
      if (options.webPush) {
        const payload = { title, body, url, tag: `pocket:${sessionID}` };
        const result = await mutateState(async (state) => {
          const sent = await sendWebPush(state, payload);
          if (sent.gone.length > 0) {
            state.subscriptions = state.subscriptions.filter((s) => !sent.gone.includes(s.endpoint));
          }
          return sent;
        });
        if (result.failed > 0 && result.errors.length > 0) {
          console.error(`[opencode-pocket] web push failed: ${result.errors.join(" | ")}`);
        }
        debug("web push", result);
      }
      if (options.nativePush) {
        const push = ctx.experimental?.push;
        if (push && typeof push.send === "function") {
          try {
            await push.send({
              id: `pocket:${sessionID}`,
              sessionID,
              title,
              body,
              attention: false
            });
          } catch (error) {
            console.error(`[opencode-pocket] native push failed: ${String(error)}`);
          }
        }
      }
    }
    const registration = await ctx.rpc.register(PocketRpc, {
      info: async () => {
        const state = await readState();
        return compact({
          version: VERSION2,
          appUrl: options.pwaUrl ?? void 0,
          webPush: options.webPush,
          nativePush: options.nativePush,
          vapidPublicKey: options.webPush ? state.vapid?.publicKey : void 0,
          subscriptions: state.subscriptions.length,
          lanAddresses: lanAddresses()
        });
      },
      upload: async (input) => {
        const data = input ?? {};
        const rel = safeRelativePath(String(data.path ?? ""));
        if (!rel) return { ok: false, error: "invalid-path" };
        const dir = await safeDirectoryRoot(String(data.directory ?? ""));
        if ("error" in dir) return { ok: false, error: dir.error };
        const abs = path3.resolve(dir.root, rel);
        const inside = path3.relative(dir.root, abs);
        if (!inside || inside.startsWith("..") || path3.isAbsolute(inside)) return { ok: false, error: "invalid-path" };
        const base64 = String(data.data ?? "");
        if (!base64) return { ok: false, error: "empty-file" };
        if (base64.length > 70 * 1024 * 1024) return { ok: false, error: "too-large" };
        const buffer = Buffer.from(base64, "base64");
        if (buffer.length === 0) return { ok: false, error: "empty-file" };
        if (buffer.length > 50 * 1024 * 1024) return { ok: false, error: "too-large" };
        const relParent = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : "";
        if (!await parentStaysInside(dir.root, relParent)) return { ok: false, error: "invalid-path" };
        const existing = await fs2.lstat(abs).catch(() => null);
        if (existing) {
          if (existing.isSymbolicLink() || existing.isDirectory()) return { ok: false, error: "invalid-path" };
          if (data.overwrite === false) return { ok: false, error: "exists" };
        }
        try {
          await fs2.mkdir(path3.dirname(abs), { recursive: true });
          const realRoot = await fs2.realpath(dir.root);
          const realParent = await fs2.realpath(path3.dirname(abs));
          if (realParent !== realRoot && !insideRoot(realRoot, realParent)) return { ok: false, error: "invalid-path" };
          await fs2.writeFile(abs, buffer);
        } catch (error) {
          const denied = error?.code === "EACCES" || error?.code === "EPERM";
          return { ok: false, error: denied ? "permission-denied" : "write-failed" };
        }
        emitUpdated("upload");
        return compact({ ok: true, path: rel, size: buffer.length });
      },
      mkdir: async (input) => {
        const data = input ?? {};
        const rel = safeRelativePath(String(data.path ?? ""));
        if (!rel) return { ok: false, error: "invalid-path" };
        const dir = await safeDirectoryRoot(String(data.directory ?? ""));
        if ("error" in dir) return { ok: false, error: dir.error };
        const abs = path3.resolve(dir.root, rel);
        const inside = path3.relative(dir.root, abs);
        if (!inside || inside.startsWith("..") || path3.isAbsolute(inside)) return { ok: false, error: "invalid-path" };
        const relParent = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : "";
        if (!await parentStaysInside(dir.root, relParent)) return { ok: false, error: "invalid-path" };
        try {
          const existing = await fs2.lstat(abs).catch(() => null);
          if (existing) {
            if (existing.isSymbolicLink()) {
              const target = await fs2.stat(abs).catch(() => null);
              return { ok: false, error: target?.isDirectory() ? "exists" : "file-exists" };
            }
            return { ok: false, error: existing.isDirectory() ? "exists" : "file-exists" };
          }
          await fs2.mkdir(abs, { recursive: true });
        } catch (error) {
          const denied = error?.code === "EACCES" || error?.code === "EPERM";
          return { ok: false, error: denied ? "permission-denied" : "write-failed" };
        }
        emitUpdated("upload");
        return compact({ ok: true, path: rel });
      },
      preview: async (input) => {
        const { sessionID } = input ?? {};
        if (!sessionID) return {};
        const state = await readState();
        const entry = state.previews?.[sessionID];
        if (!entry?.url) return {};
        const active = previewTunnels.activeUrl(sessionID, entry.url);
        if (!active && options.tunnelPreview !== false) {
          void previewTunnels.ensure(sessionID, entry.url).then((tunnelUrl) => {
            if (tunnelUrl) emitUpdated("preview");
          }).catch(() => {
          });
        }
        return compact({ url: active ?? entry.url, title: entry.title });
      },
      setPreview: async (input) => {
        const data = input ?? {};
        const url = normalizePreviewUrl(data.url ?? "");
        if (!data.sessionID || !url) return { ok: false };
        const title = typeof data.title === "string" && data.title.trim() ? data.title.trim().slice(0, 80) : void 0;
        await mutateState((state) => {
          if (!state.previews) state.previews = {};
          state.previews[data.sessionID] = compact({ url, title, at: Date.now() });
          trimState(state, options.maxDeliverables, options.maxChanges);
        });
        let publicUrl2 = url;
        if (options.tunnelPreview !== false) {
          const tunnelUrl = await previewTunnels.ensure(data.sessionID, url).catch(() => null);
          if (tunnelUrl) publicUrl2 = tunnelUrl;
        }
        emitUpdated("preview");
        return compact({ ok: true, url: publicUrl2, title });
      },
      clearPreview: async (input) => {
        const { sessionID } = input ?? {};
        if (!sessionID) return { ok: false };
        await previewTunnels.close(sessionID).catch(() => {
        });
        await mutateState((state) => {
          if (state.previews) delete state.previews[sessionID];
        });
        emitUpdated("preview");
        return { ok: true };
      },
      deliverables: async () => {
        const state = await readState();
        return { items: sortedDeliverables(state) };
      },
      changes: async (input) => {
        const { sessionID } = input ?? {};
        const state = await readState();
        const items = sessionID ? state.changes.filter((c) => c.sessionID === sessionID) : state.changes;
        return { items: [...items].sort((a, b) => b.at - a.at) };
      },
      share: async (input) => {
        const data = input ?? {};
        const result = await shareFiles({
          paths: data.paths ?? [],
          title: data.title,
          note: data.note,
          sessionID: data.sessionID,
          directory: locationDir,
          origin: "agent"
        });
        return { items: result.items, urls: result.urls };
      },
      remove: async (input) => {
        const { id } = input ?? {};
        if (!id) return { ok: false };
        const removed = await mutateState((state) => {
          if (!state.deliverables[id]) return false;
          delete state.deliverables[id];
          return true;
        });
        if (removed) emitUpdated("remove");
        return { ok: removed };
      },
      clearChanges: async (input) => {
        const { sessionID } = input ?? {};
        await mutateState((state) => {
          state.changes = sessionID ? state.changes.filter((c) => c.sessionID !== sessionID) : [];
        });
        emitUpdated("clearChanges");
        return { ok: true };
      },
      subscribe: async (input) => {
        const data = input ?? {};
        if (!data.endpoint || !data.keys?.p256dh || !data.keys?.auth)
          return { ok: false, count: (await readState()).subscriptions.length };
        const count = await mutateState((state) => {
          const record = compact({
            endpoint: data.endpoint,
            keys: { p256dh: data.keys.p256dh, auth: data.keys.auth },
            expirationTime: data.expirationTime ?? null,
            createdAt: Date.now(),
            userAgent: data.userAgent ?? void 0
          });
          state.subscriptions = [...state.subscriptions.filter((s) => s.endpoint !== record.endpoint), record];
          return state.subscriptions.length;
        });
        emitUpdated("subscribe");
        return { ok: true, count };
      },
      unsubscribe: async (input) => {
        const { endpoint } = input ?? {};
        const count = await mutateState((state) => {
          state.subscriptions = state.subscriptions.filter((s) => s.endpoint !== endpoint);
          return state.subscriptions.length;
        });
        emitUpdated("subscribe");
        return { ok: true, count };
      },
      testNotification: async (input) => {
        const data = input ?? {};
        const title = data.title?.trim() || "OpenCode Pocket";
        const body = data.body?.trim() || "Notifications are working. You will hear from Pocket when files are ready.";
        const testUrl = chatListDeepLink(options.pwaUrl) ?? options.pwaUrl ?? void 0;
        const result = await mutateState(async (state) => {
          const sent = await sendWebPush(state, {
            title,
            body,
            url: testUrl,
            tag: "pocket:test"
          });
          if (sent.gone.length > 0) {
            state.subscriptions = state.subscriptions.filter((s) => !sent.gone.includes(s.endpoint));
          }
          return sent;
        });
        let native = false;
        const push = ctx.experimental?.push;
        if (options.nativePush && push && typeof push.send === "function") {
          const state = await readState();
          const sessionID = lastSendableSession ?? state.changes[state.changes.length - 1]?.sessionID;
          if (sessionID) {
            try {
              await push.send({ id: "pocket:test", sessionID, title, body, attention: false });
              native = true;
            } catch {
              native = false;
            }
          }
        }
        return compact({
          ok: result.failed === 0 && (result.sent > 0 || native),
          webSent: result.sent,
          webFailed: result.failed,
          native,
          errors: result.errors.length > 0 ? result.errors : void 0
        });
      }
    });
    emitUpdated = (reason) => {
      try {
        void Promise.resolve(registration.events?.emit?.("updated", { reason })).catch(() => {
        });
      } catch {
      }
    };
    await ctx.tool.transform((editor) => {
      editor.namespace({
        name: "pocket",
        description: "Share workspace files with the user's phone through OpenCode Pocket."
      });
      editor.add({
        name: "share",
        description: "Publish files from this workspace to OpenCode Pocket so the user can preview, download and share them from their phone. Call this whenever you create or update a deliverable (PDF, Word/Excel/PowerPoint, image, archive, report, data export) or any file the user will want on their phone. Returns tap-to-open links; include them in your final reply.",
        input: {
          type: "object",
          properties: {
            paths: {
              type: "array",
              items: { type: "string" },
              minItems: 1,
              description: "Workspace-relative paths of the files to share."
            },
            title: { type: "string", description: "Optional short title for the deliverable." },
            note: { type: "string", description: "Optional one-line note shown in Pocket." }
          },
          required: ["paths"],
          additionalProperties: false
        },
        options: { namespace: "pocket", codemode: true },
        execute: async (input, toolCtx) => {
          const data = input ?? {};
          const paths = Array.isArray(data.paths) ? data.paths.filter((p) => typeof p === "string" && !!p.trim()) : [];
          if (paths.length === 0) {
            return { content: "pocket_share: no file paths were provided." };
          }
          const sessionID = toolCtx?.sessionID;
          const result = await shareFiles({
            paths,
            title: data.title,
            note: data.note,
            sessionID,
            directory: locationDir,
            origin: "agent"
          });
          if (result.items.length === 0) {
            return {
              content: "pocket_share: none of those files exist inside this workspace: " + paths.join(", ") + ". Pass workspace-relative paths to files that exist."
            };
          }
          const lines = result.items.map((item, index) => {
            const url = result.urls[index];
            const extra = url ? ` \u2014 ${url}` : "";
            return `- ${item.path} (${item.kind})${extra}`;
          });
          let content = `Shared ${result.items.length} file${result.items.length === 1 ? "" : "s"} with OpenCode Pocket:
${lines.join("\n")}`;
          if (result.urls.length > 0) {
            content += "\nInclude these links in your reply so the user can tap them on their phone.";
          }
          return {
            content,
            metadata: { items: result.items, urls: result.urls }
          };
        }
      });
      editor.add({
        name: "preview",
        description: "Expose a live web preview URL for the current chat (a running dev server or web page the user should see, e.g. http://localhost:5173). Call this when you build or change a website/web app and a dev server is running, or when the user asks to view the page. Pocket shows a Live button at the top of the chat that opens the URL in the user's phone browser or in-app viewer. If the dev server only listens on localhost, restart it bound to 0.0.0.0 (e.g. --host) so the phone can reach it.",
        input: {
          type: "object",
          properties: {
            url: { type: "string", description: "HTTP(S) URL to preview, e.g. http://localhost:5173" },
            title: { type: "string", description: "Optional short label, e.g. the page or app name." }
          },
          required: ["url"],
          additionalProperties: false
        },
        options: { namespace: "pocket", codemode: true },
        execute: async (input, toolCtx) => {
          const data = input ?? {};
          const url = normalizePreviewUrl(typeof data.url === "string" ? data.url : "");
          if (!url) {
            return { content: "pocket_preview: pass an http(s) URL, for example http://localhost:5173." };
          }
          const sessionID = toolCtx?.sessionID;
          if (!sessionID) {
            return { content: "pocket_preview: no active session \u2014 the preview URL was not saved." };
          }
          const title = typeof data.title === "string" && data.title.trim() ? data.title.trim().slice(0, 80) : void 0;
          await mutateState((state) => {
            if (!state.previews) state.previews = {};
            state.previews[sessionID] = compact({ url, title, at: Date.now() });
            trimState(state, options.maxDeliverables, options.maxChanges);
          });
          let tunnelUrl = null;
          if (options.tunnelPreview !== false) {
            try {
              tunnelUrl = await previewTunnels.ensure(sessionID, url);
            } catch {
              tunnelUrl = null;
            }
          }
          emitUpdated("preview");
          if (tunnelUrl) {
            return {
              content: `Live preview ready over HTTPS: ${tunnelUrl} \u2014 routed through this computer's OpenTunnel tunnel, so it opens in Pocket's Live viewer on the phone from any network (with HMR live reload). The route is temporary and closes when the preview changes or OpenCode stops.`,
              metadata: { url: tunnelUrl, target: url, title, tunneled: true }
            };
          }
          const blocked = previewTunnels.lastError(sessionID) === "blocked-host";
          return {
            content: `Live preview set for this chat: ${url}. The user sees a Live button at the top of this chat in Pocket (on their phone, localhost is replaced with this computer's LAN address; no HTTPS tunnel was available). ` + (blocked ? `The dev server rejected the tunnel host \u2014 allow ".opentunnel.xyz" in its allowed hosts (Vite: server.allowedHosts) and call pocket.preview again. ` : "") + `If the page is not reachable from the phone, make sure the dev server listens on 0.0.0.0 and that the phone is on the same Wi-Fi.`,
            metadata: { url, target: url, title, tunneled: false }
          };
        }
      });
    });
    await ctx.session.hook("context", (event) => {
      event.system.push({ type: "text", text: POCKET_INSTRUCTIONS });
    });
    const rememberChange = (sessionID, rawPath) => {
      const hit = resolveInDirectory(locationDir, rawPath);
      if (!hit) return;
      if (hit.rel.split("/").some((segment) => segment === "node_modules" || segment === ".git" || segment === "__pycache__")) return;
      let entry = pending.get(sessionID);
      if (!entry) {
        entry = { directory: locationDir, files: /* @__PURE__ */ new Set() };
        pending.set(sessionID, entry);
      }
      entry.files.add(hit.rel);
      debug("remember change", sessionID, hit.rel);
    };
    async function flushSession(sessionID, outcome) {
      const entry = pending.get(sessionID);
      pending.delete(sessionID);
      const candidates = new Set(entry ? entry.files : []);
      const startedAt = turnStarts.get(sessionID);
      turnStarts.delete(sessionID);
      const scanSince = startedAt ?? Date.now() - 12e4;
      try {
        for (const rel of await scanRecentFiles(locationDir, scanSince - 1500)) candidates.add(rel);
      } catch (error) {
        debug("scan failed", String(error));
      }
      const existing = [];
      for (const rel of candidates) {
        if (rel.split("/").some((segment) => IGNORED_DIRS.has(segment))) continue;
        try {
          const abs = path3.resolve(locationDir, rel);
          const stat = await fs2.stat(abs);
          if (!stat.isFile()) continue;
          existing.push({
            rel,
            abs,
            size: stat.size,
            mtime: Math.round(stat.mtimeMs),
            name: path3.posix.basename(rel),
            kind: kindOf(rel)
          });
        } catch {
        }
      }
      const sessionTitle = await getSessionTitle(sessionID);
      if (existing.length > 0) {
        lastSendableSession = sessionID;
        const at = Date.now();
        await mutateState((state) => {
          for (const file of existing) {
            const id = fileId(locationDir, file.rel);
            const previous = state.deliverables[id];
            const item = compact({
              ...previous ?? {},
              id,
              path: file.rel,
              directory: locationDir,
              name: file.name,
              kind: kindOf(file.name),
              origin: previous?.origin === "agent" ? "agent" : "auto",
              sessionID,
              sessionTitle: sessionTitle ?? previous?.sessionTitle,
              size: file.size,
              mtime: file.mtime,
              createdAt: previous?.createdAt ?? at,
              updatedAt: at
            });
            state.deliverables[id] = item;
            const change2 = {
              id,
              path: file.rel,
              directory: locationDir,
              name: file.name,
              kind: kindOf(file.name),
              sessionID,
              origin: "auto",
              at
            };
            state.changes.push(change2);
          }
          trimState(state, options.maxDeliverables, options.maxChanges);
        });
        emitUpdated("changes");
      }
      try {
        await notifyTurn(sessionID, existing, outcome);
      } catch (error) {
        console.error(`[opencode-pocket] notify failed: ${String(error)}`);
      }
    }
    await ctx.tool.hook("execute.after", async (event) => {
      if (event.status !== "completed") return;
      if (!await ownsSession(String(event.sessionID))) return;
      const paths = extractToolPaths(String(event.tool ?? ""), event.input);
      for (const p of paths) rememberChange(String(event.sessionID), p);
    });
    const controller = new AbortController();
    const run = async () => {
      for await (const event of ctx.event.subscribe({
        types: [
          "session.execution.started",
          "session.execution.succeeded",
          "session.execution.failed",
          "session.execution.interrupted",
          "session.tool.input.started",
          "session.tool.called",
          "filesystem.changed"
        ],
        signal: controller.signal
      })) {
        const ev = event;
        const type = ev.type;
        const data = ev.data ?? {};
        if (type === "session.execution.started") {
          const sessionID = data.sessionID;
          if (!sessionID) continue;
          if (!await ownsSession(sessionID)) continue;
          const key = dirKey(locationDir);
          const set2 = activeByDir.get(key) ?? /* @__PURE__ */ new Set();
          if (!set2.has(sessionID)) {
            set2.add(sessionID);
            turnStarts.set(sessionID, Date.now());
          }
          activeByDir.set(key, set2);
          debug("execution started", sessionID);
          continue;
        }
        if (type === "session.tool.input.started") {
          if (data.id && data.name) {
            toolNames.set(String(data.id), { name: String(data.name), sessionID: String(data.sessionID ?? "") });
          }
          continue;
        }
        if (type === "session.tool.called") {
          const sessionID = String(data.sessionID ?? "");
          const call = toolNames.get(String(data.id));
          if (!call || !sessionID) continue;
          if (!await ownsSession(sessionID)) continue;
          const paths = extractToolPaths(call.name, data.input);
          for (const p of paths) rememberChange(sessionID, p);
          continue;
        }
        if (type === "filesystem.changed") {
          const file = data.file;
          if (typeof file !== "string" || !file) continue;
          const eventDir = typeof ev.location?.directory === "string" ? ev.location.directory : locationDir;
          if (!samePath(eventDir, locationDir)) continue;
          const key = dirKey(locationDir);
          const active = activeByDir.get(key);
          if (!active || active.size === 0) continue;
          for (const sessionID of active) rememberChange(sessionID, file);
          continue;
        }
        if (type === "session.execution.succeeded" || type === "session.execution.failed" || type === "session.execution.interrupted") {
          const sessionID = data.sessionID;
          if (!sessionID) continue;
          const key = dirKey(locationDir);
          const active = activeByDir.get(key);
          const wasActive = active?.has(sessionID) ?? false;
          if (active && wasActive) {
            active.delete(sessionID);
            if (active.size === 0) activeByDir.delete(key);
          }
          if (!wasActive && !await ownsSession(sessionID)) continue;
          const outcome = type.endsWith(".failed") ? "failed" : type.endsWith(".interrupted") ? "interrupted" : "succeeded";
          debug("execution end", type, sessionID);
          await flushSession(sessionID, outcome);
        }
      }
    };
    void run().catch((error) => {
      if (!controller.signal.aborted) {
        console.error(`[opencode-pocket] event loop stopped: ${String(error)}`);
      }
    });
    return () => {
      controller.abort();
      void previewTunnels.dispose();
    };
  }
});
export {
  index_default as default
};
/*! Bundled license information:

safe-buffer/index.js:
  (*! safe-buffer. MIT License. Feross Aboukhadijeh <https://feross.org/opensource> *)
*/
