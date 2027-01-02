// @bun
var __create = Object.create;
var { getPrototypeOf: __getProtoOf, defineProperty: __defProp, getOwnPropertyNames: __getOwnPropNames } = Object;
var __hasOwnProp = Object.prototype.hasOwnProperty;
function __accessProp(key) {
  return this[key];
}
var __toESMCache_node, __toESMCache_esm, __toESM = (mod, isNodeMode, target) => {
  var canCache = mod != null && typeof mod === "object";
  if (canCache) {
    var cache = isNodeMode ? __toESMCache_node ??= /* @__PURE__ */ new WeakMap : __toESMCache_esm ??= /* @__PURE__ */ new WeakMap, cached = cache.get(mod);
    if (cached)
      return cached;
  }
  target = mod != null ? __create(__getProtoOf(mod)) : {};
  let to = isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", { value: mod, enumerable: !0 }) : target;
  if (mod && typeof mod === "object" || typeof mod === "function") {
    for (let key of __getOwnPropNames(mod))
      if (!__hasOwnProp.call(to, key))
        __defProp(to, key, {
          get: __accessProp.bind(mod, key),
          enumerable: !0
        });
  }
  if (canCache)
    cache.set(mod, to);
  return to;
};
var __commonJS = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);
var __returnValue = (v) => v;
function __exportSetter(name, newValue) {
  this[name] = __returnValue.bind(null, newValue);
}
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: !0,
      configurable: !0,
      set: __exportSetter.bind(all, name)
    });
};
var __esm = (fn, res, err) => () => {
  if (fn)
    try {
      res = fn(fn = 0);
    } catch (e) {
      err = [e];
    }
  if (err)
    throw err[0];
  return res;
};
var __require = import.meta.require;

// ../../../mcpdict-backend/node_modules/strtok3/lib/stream/Errors.js
var EndOfStreamError, AbortError;
var init_Errors = __esm(() => {
  EndOfStreamError = class EndOfStreamError extends Error {
    constructor() {
      super("End-Of-Stream");
      this.name = "EndOfStreamError";
    }
  };
  AbortError = class AbortError extends Error {
    constructor(message = "The operation was aborted") {
      super(message);
      this.name = "AbortError";
    }
  };
});
// ../../../mcpdict-backend/node_modules/strtok3/lib/stream/AbstractStreamReader.js
class AbstractStreamReader {
  constructor() {
    this.endOfStream = !1, this.interrupted = !1, this.peekQueue = [];
  }
  async peek(uint8Array, mayBeLess = !1) {
    let bytesRead = await this.read(uint8Array, mayBeLess);
    return this.peekQueue.push(uint8Array.subarray(0, bytesRead)), bytesRead;
  }
  async read(buffer, mayBeLess = !1) {
    if (buffer.length === 0)
      return 0;
    let bytesRead = this.readFromPeekBuffer(buffer);
    if (!this.endOfStream)
      bytesRead += await this.readRemainderFromStream(buffer.subarray(bytesRead), mayBeLess);
    if (bytesRead === 0 && !mayBeLess)
      throw new EndOfStreamError;
    return bytesRead;
  }
  readFromPeekBuffer(buffer) {
    let remaining = buffer.length, bytesRead = 0;
    while (this.peekQueue.length > 0 && remaining > 0) {
      let peekData = this.peekQueue.pop();
      if (!peekData)
        throw Error("peekData should be defined");
      let lenCopy = Math.min(peekData.length, remaining);
      if (buffer.set(peekData.subarray(0, lenCopy), bytesRead), bytesRead += lenCopy, remaining -= lenCopy, lenCopy < peekData.length)
        this.peekQueue.push(peekData.subarray(lenCopy));
    }
    return bytesRead;
  }
  async readRemainderFromStream(buffer, mayBeLess) {
    let bytesRead = 0;
    while (bytesRead < buffer.length && !this.endOfStream) {
      if (this.interrupted)
        throw new AbortError;
      let chunkLen = await this.readFromStream(buffer.subarray(bytesRead), mayBeLess);
      if (chunkLen === 0)
        break;
      bytesRead += chunkLen;
    }
    if (!mayBeLess && bytesRead < buffer.length)
      throw new EndOfStreamError;
    return bytesRead;
  }
}
var init_AbstractStreamReader = __esm(() => {
  init_Errors();
});

// ../../../mcpdict-backend/node_modules/strtok3/lib/stream/StreamReader.js
var init_StreamReader = __esm(() => {
  init_Errors();
  init_AbstractStreamReader();
});

// ../../../mcpdict-backend/node_modules/strtok3/lib/stream/WebStreamReader.js
var WebStreamReader;
var init_WebStreamReader = __esm(() => {
  init_AbstractStreamReader();
  WebStreamReader = class WebStreamReader extends AbstractStreamReader {
    constructor(reader) {
      super();
      this.reader = reader;
    }
    async abort() {
      return this.close();
    }
    async close() {
      this.reader.releaseLock();
    }
  };
});

// ../../../mcpdict-backend/node_modules/strtok3/lib/stream/WebStreamByobReader.js
var WebStreamByobReader;
var init_WebStreamByobReader = __esm(() => {
  init_WebStreamReader();
  WebStreamByobReader = class WebStreamByobReader extends WebStreamReader {
    async readFromStream(buffer, mayBeLess) {
      if (buffer.length === 0)
        return 0;
      let result = await this.reader.read(new Uint8Array(buffer.length), { min: mayBeLess ? void 0 : buffer.length });
      if (result.done)
        this.endOfStream = result.done;
      if (result.value)
        return buffer.set(result.value), result.value.length;
      return 0;
    }
  };
});

// ../../../mcpdict-backend/node_modules/strtok3/lib/stream/WebStreamDefaultReader.js
var WebStreamDefaultReader;
var init_WebStreamDefaultReader = __esm(() => {
  init_Errors();
  init_AbstractStreamReader();
  WebStreamDefaultReader = class WebStreamDefaultReader extends AbstractStreamReader {
    constructor(reader) {
      super();
      this.reader = reader, this.buffer = null;
    }
    writeChunk(target, chunk) {
      let written = Math.min(chunk.length, target.length);
      if (target.set(chunk.subarray(0, written)), written < chunk.length)
        this.buffer = chunk.subarray(written);
      else
        this.buffer = null;
      return written;
    }
    async readFromStream(buffer, mayBeLess) {
      if (buffer.length === 0)
        return 0;
      let totalBytesRead = 0;
      if (this.buffer)
        totalBytesRead += this.writeChunk(buffer, this.buffer);
      while (totalBytesRead < buffer.length && !this.endOfStream) {
        let result = await this.reader.read();
        if (result.done) {
          this.endOfStream = !0;
          break;
        }
        if (result.value)
          totalBytesRead += this.writeChunk(buffer.subarray(totalBytesRead), result.value);
      }
      if (!mayBeLess && totalBytesRead === 0 && this.endOfStream)
        throw new EndOfStreamError;
      return totalBytesRead;
    }
    abort() {
      return this.interrupted = !0, this.reader.cancel();
    }
    async close() {
      await this.abort(), this.reader.releaseLock();
    }
  };
});

// ../../../mcpdict-backend/node_modules/strtok3/lib/stream/WebStreamReaderFactory.js
function makeWebStreamReader(stream) {
  try {
    let reader = stream.getReader({ mode: "byob" });
    if (reader instanceof ReadableStreamDefaultReader)
      return new WebStreamDefaultReader(reader);
    return new WebStreamByobReader(reader);
  } catch (error) {
    if (error instanceof TypeError)
      return new WebStreamDefaultReader(stream.getReader());
    throw error;
  }
}
var init_WebStreamReaderFactory = __esm(() => {
  init_WebStreamByobReader();
  init_WebStreamDefaultReader();
});

// ../../../mcpdict-backend/node_modules/strtok3/lib/stream/index.js
var init_stream = __esm(() => {
  init_Errors();
  init_StreamReader();
  init_WebStreamByobReader();
  init_WebStreamDefaultReader();
  init_WebStreamReaderFactory();
});

// ../../../mcpdict-backend/node_modules/strtok3/lib/AbstractTokenizer.js
class AbstractTokenizer {
  constructor(options) {
    if (this.numBuffer = new Uint8Array(8), this.position = 0, this.onClose = options?.onClose, options?.abortSignal)
      options.abortSignal.addEventListener("abort", () => {
        this.abort();
      });
  }
  async readToken(token, position = this.position) {
    let uint8Array = new Uint8Array(token.len);
    if (await this.readBuffer(uint8Array, { position }) < token.len)
      throw new EndOfStreamError;
    return token.get(uint8Array, 0);
  }
  async peekToken(token, position = this.position) {
    let uint8Array = new Uint8Array(token.len);
    if (await this.peekBuffer(uint8Array, { position }) < token.len)
      throw new EndOfStreamError;
    return token.get(uint8Array, 0);
  }
  async readNumber(token) {
    if (await this.readBuffer(this.numBuffer, { length: token.len }) < token.len)
      throw new EndOfStreamError;
    return token.get(this.numBuffer, 0);
  }
  async peekNumber(token) {
    if (await this.peekBuffer(this.numBuffer, { length: token.len }) < token.len)
      throw new EndOfStreamError;
    return token.get(this.numBuffer, 0);
  }
  async ignore(length) {
    if (this.fileInfo.size !== void 0) {
      let bytesLeft = this.fileInfo.size - this.position;
      if (length > bytesLeft)
        return this.position += bytesLeft, bytesLeft;
    }
    return this.position += length, length;
  }
  async close() {
    await this.abort(), await this.onClose?.();
  }
  normalizeOptions(uint8Array, options) {
    if (!this.supportsRandomAccess() && options && options.position !== void 0 && options.position < this.position)
      throw Error("`options.position` must be equal or greater than `tokenizer.position`");
    return {
      ...{
        mayBeLess: !1,
        offset: 0,
        length: uint8Array.length,
        position: this.position
      },
      ...options
    };
  }
  abort() {
    return Promise.resolve();
  }
}
var init_AbstractTokenizer = __esm(() => {
  init_stream();
});

// ../../../mcpdict-backend/node_modules/strtok3/lib/ReadStreamTokenizer.js
var maxBufferSize = 256000, ReadStreamTokenizer;
var init_ReadStreamTokenizer = __esm(() => {
  init_AbstractTokenizer();
  init_stream();
  ReadStreamTokenizer = class ReadStreamTokenizer extends AbstractTokenizer {
    constructor(streamReader, options) {
      super(options);
      this.streamReader = streamReader, this.fileInfo = options?.fileInfo ?? {};
    }
    async readBuffer(uint8Array, options) {
      let normOptions = this.normalizeOptions(uint8Array, options), skipBytes = normOptions.position - this.position;
      if (skipBytes > 0)
        return await this.ignore(skipBytes), this.readBuffer(uint8Array, options);
      if (skipBytes < 0)
        throw Error("`options.position` must be equal or greater than `tokenizer.position`");
      if (normOptions.length === 0)
        return 0;
      let bytesRead = await this.streamReader.read(uint8Array.subarray(0, normOptions.length), normOptions.mayBeLess);
      if (this.position += bytesRead, (!options || !options.mayBeLess) && bytesRead < normOptions.length)
        throw new EndOfStreamError;
      return bytesRead;
    }
    async peekBuffer(uint8Array, options) {
      let normOptions = this.normalizeOptions(uint8Array, options), bytesRead = 0;
      if (normOptions.position) {
        let skipBytes = normOptions.position - this.position;
        if (skipBytes > 0) {
          let skipBuffer = new Uint8Array(normOptions.length + skipBytes);
          return bytesRead = await this.peekBuffer(skipBuffer, { mayBeLess: normOptions.mayBeLess }), uint8Array.set(skipBuffer.subarray(skipBytes)), bytesRead - skipBytes;
        }
        if (skipBytes < 0)
          throw Error("Cannot peek from a negative offset in a stream");
      }
      if (normOptions.length > 0) {
        try {
          bytesRead = await this.streamReader.peek(uint8Array.subarray(0, normOptions.length), normOptions.mayBeLess);
        } catch (err) {
          if (options?.mayBeLess && err instanceof EndOfStreamError)
            return 0;
          throw err;
        }
        if (!normOptions.mayBeLess && bytesRead < normOptions.length)
          throw new EndOfStreamError;
      }
      return bytesRead;
    }
    async ignore(length) {
      let bufSize = Math.min(maxBufferSize, length), buf = new Uint8Array(bufSize), totBytesRead = 0;
      while (totBytesRead < length) {
        let remaining = length - totBytesRead, bytesRead = await this.readBuffer(buf, { length: Math.min(bufSize, remaining) });
        if (bytesRead < 0)
          return bytesRead;
        totBytesRead += bytesRead;
      }
      return totBytesRead;
    }
    abort() {
      return this.streamReader.abort();
    }
    async close() {
      return this.streamReader.close();
    }
    supportsRandomAccess() {
      return !1;
    }
  };
});

// ../../../mcpdict-backend/node_modules/strtok3/lib/BufferTokenizer.js
var BufferTokenizer;
var init_BufferTokenizer = __esm(() => {
  init_stream();
  init_AbstractTokenizer();
  BufferTokenizer = class BufferTokenizer extends AbstractTokenizer {
    constructor(uint8Array, options) {
      super(options);
      this.uint8Array = uint8Array, this.fileInfo = { ...options?.fileInfo ?? {}, ...{ size: uint8Array.length } };
    }
    async readBuffer(uint8Array, options) {
      if (options?.position)
        this.position = options.position;
      let bytesRead = await this.peekBuffer(uint8Array, options);
      return this.position += bytesRead, bytesRead;
    }
    async peekBuffer(uint8Array, options) {
      let normOptions = this.normalizeOptions(uint8Array, options), bytes2read = Math.min(this.uint8Array.length - normOptions.position, normOptions.length);
      if (!normOptions.mayBeLess && bytes2read < normOptions.length)
        throw new EndOfStreamError;
      return uint8Array.set(this.uint8Array.subarray(normOptions.position, normOptions.position + bytes2read)), bytes2read;
    }
    close() {
      return super.close();
    }
    supportsRandomAccess() {
      return !0;
    }
    setPosition(position) {
      this.position = position;
    }
  };
});

// ../../../mcpdict-backend/node_modules/strtok3/lib/BlobTokenizer.js
var BlobTokenizer;
var init_BlobTokenizer = __esm(() => {
  init_stream();
  init_AbstractTokenizer();
  BlobTokenizer = class BlobTokenizer extends AbstractTokenizer {
    constructor(blob, options) {
      super(options);
      this.blob = blob, this.fileInfo = { ...options?.fileInfo ?? {}, ...{ size: blob.size, mimeType: blob.type } };
    }
    async readBuffer(uint8Array, options) {
      if (options?.position)
        this.position = options.position;
      let bytesRead = await this.peekBuffer(uint8Array, options);
      return this.position += bytesRead, bytesRead;
    }
    async peekBuffer(buffer, options) {
      let normOptions = this.normalizeOptions(buffer, options), bytes2read = Math.min(this.blob.size - normOptions.position, normOptions.length);
      if (!normOptions.mayBeLess && bytes2read < normOptions.length)
        throw new EndOfStreamError;
      let arrayBuffer = await this.blob.slice(normOptions.position, normOptions.position + bytes2read).arrayBuffer();
      return buffer.set(new Uint8Array(arrayBuffer)), bytes2read;
    }
    close() {
      return super.close();
    }
    supportsRandomAccess() {
      return !0;
    }
    setPosition(position) {
      this.position = position;
    }
  };
});

// ../../../mcpdict-backend/node_modules/strtok3/lib/core.js
function fromWebStream(webStream, options) {
  let webStreamReader = makeWebStreamReader(webStream), _options = options ?? {}, chainedClose = _options.onClose;
  return _options.onClose = async () => {
    if (await webStreamReader.close(), chainedClose)
      return chainedClose();
  }, new ReadStreamTokenizer(webStreamReader, _options);
}
function fromBuffer(uint8Array, options) {
  return new BufferTokenizer(uint8Array, options);
}
function fromBlob(blob, options) {
  return new BlobTokenizer(blob, options);
}
var init_core = __esm(() => {
  init_stream();
  init_ReadStreamTokenizer();
  init_BufferTokenizer();
  init_BlobTokenizer();
  init_stream();
  init_AbstractTokenizer();
});

// ../../../mcpdict-backend/node_modules/strtok3/lib/FileTokenizer.js
import { open as fsOpen } from "fs/promises";
var FileTokenizer;
var init_FileTokenizer = __esm(() => {
  init_AbstractTokenizer();
  init_stream();
  FileTokenizer = class FileTokenizer extends AbstractTokenizer {
    static async fromFile(sourceFilePath) {
      let fileHandle = await fsOpen(sourceFilePath, "r"), stat = await fileHandle.stat();
      return new FileTokenizer(fileHandle, { fileInfo: { path: sourceFilePath, size: stat.size } });
    }
    constructor(fileHandle, options) {
      super(options);
      this.fileHandle = fileHandle, this.fileInfo = options.fileInfo;
    }
    async readBuffer(uint8Array, options) {
      let normOptions = this.normalizeOptions(uint8Array, options);
      if (this.position = normOptions.position, normOptions.length === 0)
        return 0;
      let res = await this.fileHandle.read(uint8Array, 0, normOptions.length, normOptions.position);
      if (this.position += res.bytesRead, res.bytesRead < normOptions.length && (!options || !options.mayBeLess))
        throw new EndOfStreamError;
      return res.bytesRead;
    }
    async peekBuffer(uint8Array, options) {
      let normOptions = this.normalizeOptions(uint8Array, options), res = await this.fileHandle.read(uint8Array, 0, normOptions.length, normOptions.position);
      if (!normOptions.mayBeLess && res.bytesRead < normOptions.length)
        throw new EndOfStreamError;
      return res.bytesRead;
    }
    async close() {
      return await this.fileHandle.close(), super.close();
    }
    setPosition(position) {
      this.position = position;
    }
    supportsRandomAccess() {
      return !0;
    }
  };
});

// ../../../mcpdict-backend/node_modules/strtok3/lib/index.js
var fromFile;
var init_lib = __esm(() => {
  init_core();
  init_FileTokenizer();
  init_FileTokenizer();
  init_core();
  fromFile = FileTokenizer.fromFile;
});

// ../../../mcpdict-backend/node_modules/ieee754/index.js
var init_ieee754 = __esm(() => {
  /*! ieee754. BSD-3-Clause License. Feross Aboukhadijeh <https://feross.org/opensource> */
});

// ../../../mcpdict-backend/node_modules/@borewit/text-codec/lib/index.js
function textDecode(bytes, encoding = "utf-8") {
  switch (encoding.toLowerCase()) {
    case "utf-8":
    case "utf8":
      if (typeof globalThis.TextDecoder < "u")
        return new globalThis.TextDecoder("utf-8").decode(bytes);
      return decodeUTF8(bytes);
    case "utf-16le":
      return decodeUTF16LE(bytes);
    case "ascii":
      return decodeASCII(bytes);
    case "latin1":
    case "iso-8859-1":
      return decodeLatin1(bytes);
    case "windows-1252":
      return decodeWindows1252(bytes);
    default:
      throw RangeError(`Encoding '${encoding}' not supported`);
  }
}
function decodeUTF8(bytes) {
  let out = "", i = 0;
  while (i < bytes.length) {
    let b1 = bytes[i++];
    if (b1 < 128)
      out += String.fromCharCode(b1);
    else if (b1 < 224) {
      let b2 = bytes[i++] & 63;
      out += String.fromCharCode((b1 & 31) << 6 | b2);
    } else if (b1 < 240) {
      let b2 = bytes[i++] & 63, b3 = bytes[i++] & 63;
      out += String.fromCharCode((b1 & 15) << 12 | b2 << 6 | b3);
    } else {
      let b2 = bytes[i++] & 63, b3 = bytes[i++] & 63, b4 = bytes[i++] & 63, cp = (b1 & 7) << 18 | b2 << 12 | b3 << 6 | b4;
      cp -= 65536, out += String.fromCharCode(55296 + (cp >> 10 & 1023), 56320 + (cp & 1023));
    }
  }
  return out;
}
function decodeUTF16LE(bytes) {
  let out = "";
  for (let i = 0;i < bytes.length; i += 2)
    out += String.fromCharCode(bytes[i] | bytes[i + 1] << 8);
  return out;
}
function decodeASCII(bytes) {
  return String.fromCharCode(...bytes.map((b) => b & 127));
}
function decodeLatin1(bytes) {
  return String.fromCharCode(...bytes);
}
function decodeWindows1252(bytes) {
  let out = "";
  for (let b of bytes)
    if (b >= 128 && b <= 159 && WINDOWS_1252_EXTRA[b])
      out += WINDOWS_1252_EXTRA[b];
    else
      out += String.fromCharCode(b);
  return out;
}
var WINDOWS_1252_EXTRA, WINDOWS_1252_REVERSE;
var init_lib2 = __esm(() => {
  WINDOWS_1252_EXTRA = {
    128: "\u20AC",
    130: "\u201A",
    131: "\u0192",
    132: "\u201E",
    133: "\u2026",
    134: "\u2020",
    135: "\u2021",
    136: "\u02C6",
    137: "\u2030",
    138: "\u0160",
    139: "\u2039",
    140: "\u0152",
    142: "\u017D",
    145: "\u2018",
    146: "\u2019",
    147: "\u201C",
    148: "\u201D",
    149: "\u2022",
    150: "\u2013",
    151: "\u2014",
    152: "\u02DC",
    153: "\u2122",
    154: "\u0161",
    155: "\u203A",
    156: "\u0153",
    158: "\u017E",
    159: "\u0178"
  }, WINDOWS_1252_REVERSE = {};
  for (let [code, char] of Object.entries(WINDOWS_1252_EXTRA))
    WINDOWS_1252_REVERSE[char] = Number.parseInt(code);
});

// ../../../mcpdict-backend/node_modules/token-types/lib/index.js
function dv(array) {
  return new DataView(array.buffer, array.byteOffset);
}

class StringType2 {
  constructor(len, encoding) {
    this.len = len, this.encoding = encoding;
  }
  get(data, offset = 0) {
    let bytes = data.subarray(offset, offset + this.len);
    return textDecode(bytes, this.encoding);
  }
}
var UINT8, UINT16_LE, UINT16_BE, UINT32_LE, UINT32_BE, INT32_BE, UINT64_LE;
var init_lib3 = __esm(() => {
  init_ieee754();
  init_lib2();
  UINT8 = {
    len: 1,
    get(array, offset) {
      return dv(array).getUint8(offset);
    },
    put(array, offset, value) {
      return dv(array).setUint8(offset, value), offset + 1;
    }
  }, UINT16_LE = {
    len: 2,
    get(array, offset) {
      return dv(array).getUint16(offset, !0);
    },
    put(array, offset, value) {
      return dv(array).setUint16(offset, value, !0), offset + 2;
    }
  }, UINT16_BE = {
    len: 2,
    get(array, offset) {
      return dv(array).getUint16(offset);
    },
    put(array, offset, value) {
      return dv(array).setUint16(offset, value), offset + 2;
    }
  }, UINT32_LE = {
    len: 4,
    get(array, offset) {
      return dv(array).getUint32(offset, !0);
    },
    put(array, offset, value) {
      return dv(array).setUint32(offset, value, !0), offset + 4;
    }
  }, UINT32_BE = {
    len: 4,
    get(array, offset) {
      return dv(array).getUint32(offset);
    },
    put(array, offset, value) {
      return dv(array).setUint32(offset, value), offset + 4;
    }
  }, INT32_BE = {
    len: 4,
    get(array, offset) {
      return dv(array).getInt32(offset);
    },
    put(array, offset, value) {
      return dv(array).setInt32(offset, value), offset + 4;
    }
  }, UINT64_LE = {
    len: 8,
    get(array, offset) {
      return dv(array).getBigUint64(offset, !0);
    },
    put(array, offset, value) {
      return dv(array).setBigUint64(offset, value, !0), offset + 8;
    }
  };
});

// ../../../mcpdict-backend/node_modules/ms/index.js
var require_ms = __commonJS(function(exports, module) {
  var s = 1000, m = s * 60, h = m * 60, d = h * 24, w = d * 7, y = d * 365.25;
  module.exports = function(val, options) {
    options = options || {};
    var type = typeof val;
    if (type === "string" && val.length > 0)
      return parse(val);
    else if (type === "number" && isFinite(val))
      return options.long ? fmtLong(val) : fmtShort(val);
    throw Error("val is not a non-empty string or a valid number. val=" + JSON.stringify(val));
  };
  function parse(str) {
    if (str = String(str), str.length > 100)
      return;
    var match = /^(-?(?:\d+)?\.?\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i.exec(str);
    if (!match)
      return;
    var n = parseFloat(match[1]), type = (match[2] || "ms").toLowerCase();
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
        return;
    }
  }
  function fmtShort(ms) {
    var msAbs = Math.abs(ms);
    if (msAbs >= d)
      return Math.round(ms / d) + "d";
    if (msAbs >= h)
      return Math.round(ms / h) + "h";
    if (msAbs >= m)
      return Math.round(ms / m) + "m";
    if (msAbs >= s)
      return Math.round(ms / s) + "s";
    return ms + "ms";
  }
  function fmtLong(ms) {
    var msAbs = Math.abs(ms);
    if (msAbs >= d)
      return plural(ms, msAbs, d, "day");
    if (msAbs >= h)
      return plural(ms, msAbs, h, "hour");
    if (msAbs >= m)
      return plural(ms, msAbs, m, "minute");
    if (msAbs >= s)
      return plural(ms, msAbs, s, "second");
    return ms + " ms";
  }
  function plural(ms, msAbs, n, name) {
    var isPlural = msAbs >= n * 1.5;
    return Math.round(ms / n) + " " + name + (isPlural ? "s" : "");
  }
});

// ../../../mcpdict-backend/node_modules/debug/src/common.js
var require_common = __commonJS(function(exports, module) {
  function setup(env) {
    createDebug.debug = createDebug, createDebug.default = createDebug, createDebug.coerce = coerce, createDebug.disable = disable, createDebug.enable = enable, createDebug.enabled = enabled, createDebug.humanize = require_ms(), createDebug.destroy = destroy, Object.keys(env).forEach((key) => {
      createDebug[key] = env[key];
    }), createDebug.names = [], createDebug.skips = [], createDebug.formatters = {};
    function selectColor(namespace) {
      let hash = 0;
      for (let i = 0;i < namespace.length; i++)
        hash = (hash << 5) - hash + namespace.charCodeAt(i), hash |= 0;
      return createDebug.colors[Math.abs(hash) % createDebug.colors.length];
    }
    createDebug.selectColor = selectColor;
    function createDebug(namespace) {
      let prevTime, enableOverride = null, namespacesCache, enabledCache;
      function debug(...args) {
        if (!debug.enabled)
          return;
        let self = debug, curr = Number(/* @__PURE__ */ new Date), ms = curr - (prevTime || curr);
        if (self.diff = ms, self.prev = prevTime, self.curr = curr, prevTime = curr, args[0] = createDebug.coerce(args[0]), typeof args[0] !== "string")
          args.unshift("%O");
        let index = 0;
        args[0] = args[0].replace(/%([a-zA-Z%])/g, (match, format) => {
          if (match === "%%")
            return "%";
          index++;
          let formatter = createDebug.formatters[format];
          if (typeof formatter === "function") {
            let val = args[index];
            match = formatter.call(self, val), args.splice(index, 1), index--;
          }
          return match;
        }), createDebug.formatArgs.call(self, args), (self.log || createDebug.log).apply(self, args);
      }
      if (debug.namespace = namespace, debug.useColors = createDebug.useColors(), debug.color = createDebug.selectColor(namespace), debug.extend = extend, debug.destroy = createDebug.destroy, Object.defineProperty(debug, "enabled", {
        enumerable: !0,
        configurable: !1,
        get: () => {
          if (enableOverride !== null)
            return enableOverride;
          if (namespacesCache !== createDebug.namespaces)
            namespacesCache = createDebug.namespaces, enabledCache = createDebug.enabled(namespace);
          return enabledCache;
        },
        set: (v) => {
          enableOverride = v;
        }
      }), typeof createDebug.init === "function")
        createDebug.init(debug);
      return debug;
    }
    function extend(namespace, delimiter) {
      let newDebug = createDebug(this.namespace + (typeof delimiter > "u" ? ":" : delimiter) + namespace);
      return newDebug.log = this.log, newDebug;
    }
    function enable(namespaces) {
      createDebug.save(namespaces), createDebug.namespaces = namespaces, createDebug.names = [], createDebug.skips = [];
      let split = (typeof namespaces === "string" ? namespaces : "").trim().replace(/\s+/g, ",").split(",").filter(Boolean);
      for (let ns of split)
        if (ns[0] === "-")
          createDebug.skips.push(ns.slice(1));
        else
          createDebug.names.push(ns);
    }
    function matchesTemplate(search, template) {
      let searchIndex = 0, templateIndex = 0, starIndex = -1, matchIndex = 0;
      while (searchIndex < search.length)
        if (templateIndex < template.length && (template[templateIndex] === search[searchIndex] || template[templateIndex] === "*"))
          if (template[templateIndex] === "*")
            starIndex = templateIndex, matchIndex = searchIndex, templateIndex++;
          else
            searchIndex++, templateIndex++;
        else if (starIndex !== -1)
          templateIndex = starIndex + 1, matchIndex++, searchIndex = matchIndex;
        else
          return !1;
      while (templateIndex < template.length && template[templateIndex] === "*")
        templateIndex++;
      return templateIndex === template.length;
    }
    function disable() {
      let namespaces = [
        ...createDebug.names,
        ...createDebug.skips.map((namespace) => "-" + namespace)
      ].join(",");
      return createDebug.enable(""), namespaces;
    }
    function enabled(name) {
      for (let skip of createDebug.skips)
        if (matchesTemplate(name, skip))
          return !1;
      for (let ns of createDebug.names)
        if (matchesTemplate(name, ns))
          return !0;
      return !1;
    }
    function coerce(val) {
      if (val instanceof Error)
        return val.stack || val.message;
      return val;
    }
    function destroy() {
      console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.");
    }
    return createDebug.enable(createDebug.load()), createDebug;
  }
  module.exports = setup;
});

// ../../../mcpdict-backend/node_modules/debug/src/browser.js
var require_browser = __commonJS(function(exports, module) {
  exports.formatArgs = formatArgs;
  exports.save = save;
  exports.load = load;
  exports.useColors = useColors;
  exports.storage = localstorage();
  exports.destroy = (() => {
    let warned = !1;
    return () => {
      if (!warned)
        warned = !0, console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.");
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
    if (typeof window < "u" && window.process && (window.process.type === "renderer" || window.process.__nwjs))
      return !0;
    if (typeof navigator < "u" && navigator.userAgent && navigator.userAgent.toLowerCase().match(/(edge|trident)\/(\d+)/))
      return !1;
    let m;
    return typeof document < "u" && document.documentElement && document.documentElement.style && document.documentElement.style.WebkitAppearance || typeof window < "u" && window.console && (window.console.firebug || window.console.exception && window.console.table) || typeof navigator < "u" && navigator.userAgent && (m = navigator.userAgent.toLowerCase().match(/firefox\/(\d+)/)) && parseInt(m[1], 10) >= 31 || typeof navigator < "u" && navigator.userAgent && navigator.userAgent.toLowerCase().match(/applewebkit\/(\d+)/);
  }
  function formatArgs(args) {
    if (args[0] = (this.useColors ? "%c" : "") + this.namespace + (this.useColors ? " %c" : " ") + args[0] + (this.useColors ? "%c " : " ") + "+" + module.exports.humanize(this.diff), !this.useColors)
      return;
    let c = "color: " + this.color;
    args.splice(1, 0, c, "color: inherit");
    let index = 0, lastC = 0;
    args[0].replace(/%[a-zA-Z%]/g, (match) => {
      if (match === "%%")
        return;
      if (index++, match === "%c")
        lastC = index;
    }), args.splice(lastC, 0, c);
  }
  exports.log = console.debug || console.log || (() => {});
  function save(namespaces) {
    try {
      if (namespaces)
        exports.storage.setItem("debug", namespaces);
      else
        exports.storage.removeItem("debug");
    } catch (error) {}
  }
  function load() {
    let r;
    try {
      r = exports.storage.getItem("debug") || exports.storage.getItem("DEBUG");
    } catch (error) {}
    if (!r && typeof process < "u" && "env" in process)
      r = process.env.DEBUG;
    return r;
  }
  function localstorage() {
    try {
      return localStorage;
    } catch (error) {}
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
});

// ../../../mcpdict-backend/node_modules/debug/src/node.js
var require_node = __commonJS(function(exports, module) {
  var tty = __require("tty"), util = __require("util");
  exports.init = init;
  exports.log = log;
  exports.formatArgs = formatArgs;
  exports.save = save;
  exports.load = load;
  exports.useColors = useColors;
  exports.destroy = util.deprecate(() => {}, "Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.");
  exports.colors = [6, 2, 3, 4, 5, 1];
  try {
    let supportsColor = (()=>{throw new Error("Cannot require module "+"supports-color");})();
    if (supportsColor && (supportsColor.stderr || supportsColor).level >= 2)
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
  } catch (error) {}
  exports.inspectOpts = Object.keys(process.env).filter((key) => /^debug_/i.test(key)).reduce((obj, key) => {
    let prop = key.substring(6).toLowerCase().replace(/_([a-z])/g, (_, k) => k.toUpperCase()), val = process.env[key];
    if (/^(yes|on|true|enabled)$/i.test(val))
      val = !0;
    else if (/^(no|off|false|disabled)$/i.test(val))
      val = !1;
    else if (val === "null")
      val = null;
    else
      val = Number(val);
    return obj[prop] = val, obj;
  }, {});
  function useColors() {
    return "colors" in exports.inspectOpts ? Boolean(exports.inspectOpts.colors) : tty.isatty(process.stderr.fd);
  }
  function formatArgs(args) {
    let { namespace: name, useColors } = this;
    if (useColors) {
      let c = this.color, colorCode = "\x1B[3" + (c < 8 ? c : "8;5;" + c), prefix = `  ${colorCode};1m${name} \x1B[0m`;
      args[0] = prefix + args[0].split(`
`).join(`
` + prefix), args.push(colorCode + "m+" + module.exports.humanize(this.diff) + "\x1B[0m");
    } else
      args[0] = getDate() + name + " " + args[0];
  }
  function getDate() {
    if (exports.inspectOpts.hideDate)
      return "";
    return (/* @__PURE__ */ new Date()).toISOString() + " ";
  }
  function log(...args) {
    return process.stderr.write(util.formatWithOptions(exports.inspectOpts, ...args) + `
`);
  }
  function save(namespaces) {
    if (namespaces)
      process.env.DEBUG = namespaces;
    else
      delete process.env.DEBUG;
  }
  function load() {
    return process.env.DEBUG;
  }
  function init(debug) {
    debug.inspectOpts = {};
    let keys = Object.keys(exports.inspectOpts);
    for (let i = 0;i < keys.length; i++)
      debug.inspectOpts[keys[i]] = exports.inspectOpts[keys[i]];
  }
  module.exports = require_common()(exports);
  var { formatters } = module.exports;
  formatters.o = function(v) {
    return this.inspectOpts.colors = this.useColors, util.inspect(v, this.inspectOpts).split(`
`).map((str) => str.trim()).join(" ");
  };
  formatters.O = function(v) {
    return this.inspectOpts.colors = this.useColors, util.inspect(v, this.inspectOpts);
  };
});

// ../../../mcpdict-backend/node_modules/debug/src/index.js
var require_src = __commonJS(function(exports, module) {
  if (typeof process > "u" || process.type === "renderer" || !1 || process.__nwjs)
    module.exports = require_browser();
  else
    module.exports = require_node();
});

// ../../../mcpdict-backend/node_modules/@tokenizer/inflate/lib/ZipToken.js
var Signature, DataDescriptor, LocalFileHeaderToken, EndOfCentralDirectoryRecordToken, FileHeader;
var init_ZipToken = __esm(() => {
  init_lib3();
  Signature = {
    LocalFileHeader: 67324752,
    DataDescriptor: 134695760,
    CentralFileHeader: 33639248,
    EndOfCentralDirectory: 101010256
  }, DataDescriptor = {
    get(array) {
      return {
        signature: UINT32_LE.get(array, 0),
        compressedSize: UINT32_LE.get(array, 8),
        uncompressedSize: UINT32_LE.get(array, 12)
      };
    },
    len: 16
  }, LocalFileHeaderToken = {
    get(array) {
      let flags = UINT16_LE.get(array, 6);
      return {
        signature: UINT32_LE.get(array, 0),
        minVersion: UINT16_LE.get(array, 4),
        dataDescriptor: !!(flags & 8),
        compressedMethod: UINT16_LE.get(array, 8),
        compressedSize: UINT32_LE.get(array, 18),
        uncompressedSize: UINT32_LE.get(array, 22),
        filenameLength: UINT16_LE.get(array, 26),
        extraFieldLength: UINT16_LE.get(array, 28),
        filename: null
      };
    },
    len: 30
  }, EndOfCentralDirectoryRecordToken = {
    get(array) {
      return {
        signature: UINT32_LE.get(array, 0),
        nrOfThisDisk: UINT16_LE.get(array, 4),
        nrOfThisDiskWithTheStart: UINT16_LE.get(array, 6),
        nrOfEntriesOnThisDisk: UINT16_LE.get(array, 8),
        nrOfEntriesOfSize: UINT16_LE.get(array, 10),
        sizeOfCd: UINT32_LE.get(array, 12),
        offsetOfStartOfCd: UINT32_LE.get(array, 16),
        zipFileCommentLength: UINT16_LE.get(array, 20)
      };
    },
    len: 22
  }, FileHeader = {
    get(array) {
      let flags = UINT16_LE.get(array, 8);
      return {
        signature: UINT32_LE.get(array, 0),
        minVersion: UINT16_LE.get(array, 6),
        dataDescriptor: !!(flags & 8),
        compressedMethod: UINT16_LE.get(array, 10),
        compressedSize: UINT32_LE.get(array, 20),
        uncompressedSize: UINT32_LE.get(array, 24),
        filenameLength: UINT16_LE.get(array, 28),
        extraFieldLength: UINT16_LE.get(array, 30),
        fileCommentLength: UINT16_LE.get(array, 32),
        relativeOffsetOfLocalHeader: UINT32_LE.get(array, 42),
        filename: null
      };
    },
    len: 46
  };
});

// ../../../mcpdict-backend/node_modules/@tokenizer/inflate/lib/ZipHandler.js
function signatureToArray(signature) {
  let signatureBytes = new Uint8Array(UINT32_LE.len);
  return UINT32_LE.put(signatureBytes, 0, signature), signatureBytes;
}

class ZipHandler {
  constructor(tokenizer) {
    this.tokenizer = tokenizer, this.syncBuffer = new Uint8Array(syncBufferSize);
  }
  async isZip() {
    return await this.peekSignature() === Signature.LocalFileHeader;
  }
  peekSignature() {
    return this.tokenizer.peekToken(UINT32_LE);
  }
  async findEndOfCentralDirectoryLocator() {
    let randomReadTokenizer = this.tokenizer, chunkLength = Math.min(16384, randomReadTokenizer.fileInfo.size), buffer = this.syncBuffer.subarray(0, chunkLength);
    await this.tokenizer.readBuffer(buffer, { position: randomReadTokenizer.fileInfo.size - chunkLength });
    for (let i = buffer.length - 4;i >= 0; i--)
      if (buffer[i] === eocdSignatureBytes[0] && buffer[i + 1] === eocdSignatureBytes[1] && buffer[i + 2] === eocdSignatureBytes[2] && buffer[i + 3] === eocdSignatureBytes[3])
        return randomReadTokenizer.fileInfo.size - chunkLength + i;
    return -1;
  }
  async readCentralDirectory() {
    if (!this.tokenizer.supportsRandomAccess()) {
      debug("Cannot reading central-directory without random-read support");
      return;
    }
    debug("Reading central-directory...");
    let pos = this.tokenizer.position, offset = await this.findEndOfCentralDirectoryLocator();
    if (offset > 0) {
      debug("Central-directory 32-bit signature found");
      let eocdHeader = await this.tokenizer.readToken(EndOfCentralDirectoryRecordToken, offset), files = [];
      this.tokenizer.setPosition(eocdHeader.offsetOfStartOfCd);
      for (let n = 0;n < eocdHeader.nrOfEntriesOfSize; ++n) {
        let entry = await this.tokenizer.readToken(FileHeader);
        if (entry.signature !== Signature.CentralFileHeader)
          throw Error("Expected Central-File-Header signature");
        entry.filename = await this.tokenizer.readToken(new StringType2(entry.filenameLength, "utf-8")), await this.tokenizer.ignore(entry.extraFieldLength), await this.tokenizer.ignore(entry.fileCommentLength), files.push(entry), debug(`Add central-directory file-entry: n=${n + 1}/${files.length}: filename=${files[n].filename}`);
      }
      return this.tokenizer.setPosition(pos), files;
    }
    this.tokenizer.setPosition(pos);
  }
  async unzip(fileCb) {
    let entries = await this.readCentralDirectory();
    if (entries)
      return this.iterateOverCentralDirectory(entries, fileCb);
    let stop = !1;
    do {
      let zipHeader = await this.readLocalFileHeader();
      if (!zipHeader)
        break;
      let next = fileCb(zipHeader);
      stop = !!next.stop;
      let fileData;
      if (await this.tokenizer.ignore(zipHeader.extraFieldLength), zipHeader.dataDescriptor && zipHeader.compressedSize === 0) {
        let chunks = [], len = syncBufferSize;
        debug("Compressed-file-size unknown, scanning for next data-descriptor-signature....");
        let nextHeaderIndex = -1;
        while (nextHeaderIndex < 0 && len === syncBufferSize) {
          len = await this.tokenizer.peekBuffer(this.syncBuffer, { mayBeLess: !0 }), nextHeaderIndex = indexOf(this.syncBuffer.subarray(0, len), ddSignatureArray);
          let size = nextHeaderIndex >= 0 ? nextHeaderIndex : len;
          if (next.handler) {
            let data = new Uint8Array(size);
            await this.tokenizer.readBuffer(data), chunks.push(data);
          } else
            await this.tokenizer.ignore(size);
        }
        if (debug(`Found data-descriptor-signature at pos=${this.tokenizer.position}`), next.handler)
          await this.inflate(zipHeader, mergeArrays(chunks), next.handler);
      } else if (next.handler)
        debug(`Reading compressed-file-data: ${zipHeader.compressedSize} bytes`), fileData = new Uint8Array(zipHeader.compressedSize), await this.tokenizer.readBuffer(fileData), await this.inflate(zipHeader, fileData, next.handler);
      else
        debug(`Ignoring compressed-file-data: ${zipHeader.compressedSize} bytes`), await this.tokenizer.ignore(zipHeader.compressedSize);
      if (debug(`Reading data-descriptor at pos=${this.tokenizer.position}`), zipHeader.dataDescriptor) {
        if ((await this.tokenizer.readToken(DataDescriptor)).signature !== 134695760)
          throw Error(`Expected data-descriptor-signature at position ${this.tokenizer.position - DataDescriptor.len}`);
      }
    } while (!stop);
  }
  async iterateOverCentralDirectory(entries, fileCb) {
    for (let fileHeader of entries) {
      let next = fileCb(fileHeader);
      if (next.handler) {
        this.tokenizer.setPosition(fileHeader.relativeOffsetOfLocalHeader);
        let zipHeader = await this.readLocalFileHeader();
        if (zipHeader) {
          await this.tokenizer.ignore(zipHeader.extraFieldLength);
          let fileData = new Uint8Array(fileHeader.compressedSize);
          await this.tokenizer.readBuffer(fileData), await this.inflate(zipHeader, fileData, next.handler);
        }
      }
      if (next.stop)
        break;
    }
  }
  async inflate(zipHeader, fileData, cb) {
    if (zipHeader.compressedMethod === 0)
      return cb(fileData);
    if (zipHeader.compressedMethod !== 8)
      throw Error(`Unsupported ZIP compression method: ${zipHeader.compressedMethod}`);
    debug(`Decompress filename=${zipHeader.filename}, compressed-size=${fileData.length}`);
    let uncompressedData = await ZipHandler.decompressDeflateRaw(fileData);
    return cb(uncompressedData);
  }
  static async decompressDeflateRaw(data) {
    let input = new ReadableStream({
      start(controller) {
        controller.enqueue(data), controller.close();
      }
    }), ds = new DecompressionStream("deflate-raw"), output = input.pipeThrough(ds);
    try {
      let buffer = await new Response(output).arrayBuffer();
      return new Uint8Array(buffer);
    } catch (err) {
      let message = err instanceof Error ? `Failed to deflate ZIP entry: ${err.message}` : "Unknown decompression error in ZIP entry";
      throw TypeError(message);
    }
  }
  async readLocalFileHeader() {
    let signature = await this.tokenizer.peekToken(UINT32_LE);
    if (signature === Signature.LocalFileHeader) {
      let header = await this.tokenizer.readToken(LocalFileHeaderToken);
      return header.filename = await this.tokenizer.readToken(new StringType2(header.filenameLength, "utf-8")), header;
    }
    if (signature === Signature.CentralFileHeader)
      return !1;
    if (signature === 3759263696)
      throw Error("Encrypted ZIP");
    throw Error("Unexpected signature");
  }
}
function indexOf(buffer, portion) {
  let bufferLength = buffer.length, portionLength = portion.length;
  if (portionLength > bufferLength)
    return -1;
  for (let i = 0;i <= bufferLength - portionLength; i++) {
    let found = !0;
    for (let j = 0;j < portionLength; j++)
      if (buffer[i + j] !== portion[j]) {
        found = !1;
        break;
      }
    if (found)
      return i;
  }
  return -1;
}
function mergeArrays(chunks) {
  let totalLength = chunks.reduce((acc, curr) => acc + curr.length, 0), mergedArray = new Uint8Array(totalLength), offset = 0;
  for (let chunk of chunks)
    mergedArray.set(chunk, offset), offset += chunk.length;
  return mergedArray;
}
var import_debug, debug, syncBufferSize = 262144, ddSignatureArray, eocdSignatureBytes;
var init_ZipHandler = __esm(() => {
  init_lib3();
  init_ZipToken();
  import_debug = __toESM(require_src(), 1);
  debug = import_debug.default("tokenizer:inflate"), ddSignatureArray = signatureToArray(Signature.DataDescriptor), eocdSignatureBytes = signatureToArray(Signature.EndOfCentralDirectory);
});

// ../../../mcpdict-backend/node_modules/@tokenizer/inflate/lib/GzipHandler.js
class GzipHandler {
  constructor(tokenizer) {
    this.tokenizer = tokenizer;
  }
  inflate() {
    let tokenizer = this.tokenizer;
    return new ReadableStream({
      async pull(controller) {
        let buffer = new Uint8Array(1024), size = await tokenizer.readBuffer(buffer, { mayBeLess: !0 });
        if (size === 0) {
          controller.close();
          return;
        }
        controller.enqueue(buffer.subarray(0, size));
      }
    }).pipeThrough(new DecompressionStream("gzip"));
  }
}

// ../../../mcpdict-backend/node_modules/@tokenizer/inflate/lib/index.js
var init_lib4 = __esm(() => {
  init_ZipHandler();
});

// ../../../mcpdict-backend/node_modules/uint8array-extras/index.js
function getUintBE(view) {
  let { byteLength } = view;
  if (byteLength === 6)
    return view.getUint16(0) * 4294967296 + view.getUint32(2);
  if (byteLength === 5)
    return view.getUint8(0) * 4294967296 + view.getUint32(1);
  if (byteLength === 4)
    return view.getUint32(0);
  if (byteLength === 3)
    return view.getUint8(0) * 65536 + view.getUint16(1);
  if (byteLength === 2)
    return view.getUint16(0);
  if (byteLength === 1)
    return view.getUint8(0);
}
var cachedDecoders, cachedEncoder, byteToHexLookupTable;
var init_uint8array_extras = __esm(() => {
  cachedDecoders = {
    utf8: new globalThis.TextDecoder("utf8")
  }, cachedEncoder = new globalThis.TextEncoder, byteToHexLookupTable = Array.from({ length: 256 }, (_, index) => index.toString(16).padStart(2, "0"));
});

// ../../../mcpdict-backend/node_modules/file-type/util.js
function stringToBytes(string, encoding) {
  if (encoding === "utf-16le") {
    let bytes = [];
    for (let index = 0;index < string.length; index++) {
      let code = string.charCodeAt(index);
      bytes.push(code & 255, code >> 8 & 255);
    }
    return bytes;
  }
  if (encoding === "utf-16be") {
    let bytes = [];
    for (let index = 0;index < string.length; index++) {
      let code = string.charCodeAt(index);
      bytes.push(code >> 8 & 255, code & 255);
    }
    return bytes;
  }
  return [...string].map((character) => character.charCodeAt(0));
}
function tarHeaderChecksumMatches(arrayBuffer, offset = 0) {
  let readSum = Number.parseInt(new StringType2(6).get(arrayBuffer, 148).replace(/\0.*$/, "").trim(), 8);
  if (Number.isNaN(readSum))
    return !1;
  let sum = 256;
  for (let index = offset;index < offset + 148; index++)
    sum += arrayBuffer[index];
  for (let index = offset + 156;index < offset + 512; index++)
    sum += arrayBuffer[index];
  return readSum === sum;
}
var uint32SyncSafeToken;
var init_util = __esm(() => {
  init_lib3();
  uint32SyncSafeToken = {
    get: (buffer, offset) => buffer[offset + 3] & 127 | buffer[offset + 2] << 7 | buffer[offset + 1] << 14 | buffer[offset] << 21,
    len: 4
  };
});

// ../../../mcpdict-backend/node_modules/file-type/supported.js
var extensions, mimeTypes;
var init_supported = __esm(() => {
  extensions = [
    "jpg",
    "png",
    "apng",
    "gif",
    "webp",
    "flif",
    "xcf",
    "cr2",
    "cr3",
    "orf",
    "arw",
    "dng",
    "nef",
    "rw2",
    "raf",
    "tif",
    "bmp",
    "icns",
    "jxr",
    "psd",
    "indd",
    "zip",
    "tar",
    "rar",
    "gz",
    "bz2",
    "7z",
    "dmg",
    "mp4",
    "mid",
    "mkv",
    "webm",
    "mov",
    "avi",
    "mpg",
    "mp2",
    "mp3",
    "m4a",
    "oga",
    "ogg",
    "ogv",
    "opus",
    "flac",
    "wav",
    "spx",
    "amr",
    "pdf",
    "epub",
    "elf",
    "macho",
    "exe",
    "swf",
    "rtf",
    "wasm",
    "woff",
    "woff2",
    "eot",
    "ttf",
    "otf",
    "ttc",
    "ico",
    "flv",
    "ps",
    "xz",
    "sqlite",
    "nes",
    "crx",
    "xpi",
    "cab",
    "deb",
    "ar",
    "rpm",
    "Z",
    "lz",
    "cfb",
    "mxf",
    "mts",
    "blend",
    "bpg",
    "docx",
    "pptx",
    "xlsx",
    "3gp",
    "3g2",
    "j2c",
    "jp2",
    "jpm",
    "jpx",
    "mj2",
    "aif",
    "qcp",
    "odt",
    "ods",
    "odp",
    "xml",
    "mobi",
    "heic",
    "cur",
    "ktx",
    "ape",
    "wv",
    "dcm",
    "ics",
    "glb",
    "pcap",
    "dsf",
    "lnk",
    "alias",
    "voc",
    "ac3",
    "m4v",
    "m4p",
    "m4b",
    "f4v",
    "f4p",
    "f4b",
    "f4a",
    "mie",
    "asf",
    "ogm",
    "ogx",
    "mpc",
    "arrow",
    "shp",
    "aac",
    "mp1",
    "it",
    "s3m",
    "xm",
    "skp",
    "avif",
    "eps",
    "lzh",
    "pgp",
    "asar",
    "stl",
    "chm",
    "3mf",
    "zst",
    "jxl",
    "vcf",
    "jls",
    "pst",
    "dwg",
    "parquet",
    "class",
    "arj",
    "cpio",
    "ace",
    "avro",
    "icc",
    "fbx",
    "vsdx",
    "vtt",
    "apk",
    "drc",
    "lz4",
    "potx",
    "xltx",
    "dotx",
    "xltm",
    "ott",
    "ots",
    "otp",
    "odg",
    "otg",
    "xlsm",
    "docm",
    "dotm",
    "potm",
    "pptm",
    "jar",
    "rm",
    "ppsm",
    "ppsx",
    "tar.gz",
    "reg",
    "dat"
  ], mimeTypes = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/flif",
    "image/x-xcf",
    "image/x-canon-cr2",
    "image/x-canon-cr3",
    "image/tiff",
    "image/bmp",
    "image/vnd.ms-photo",
    "image/vnd.adobe.photoshop",
    "application/x-indesign",
    "application/epub+zip",
    "application/x-xpinstall",
    "application/vnd.ms-powerpoint.slideshow.macroenabled.12",
    "application/vnd.oasis.opendocument.text",
    "application/vnd.oasis.opendocument.spreadsheet",
    "application/vnd.oasis.opendocument.presentation",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.openxmlformats-officedocument.presentationml.slideshow",
    "application/zip",
    "application/x-tar",
    "application/x-rar-compressed",
    "application/gzip",
    "application/x-bzip2",
    "application/x-7z-compressed",
    "application/x-apple-diskimage",
    "application/vnd.apache.arrow.file",
    "video/mp4",
    "audio/midi",
    "video/matroska",
    "video/webm",
    "video/quicktime",
    "video/vnd.avi",
    "audio/wav",
    "audio/qcelp",
    "audio/x-ms-asf",
    "video/x-ms-asf",
    "application/vnd.ms-asf",
    "video/mpeg",
    "video/3gpp",
    "audio/mpeg",
    "audio/mp4",
    "video/ogg",
    "audio/ogg",
    "audio/ogg; codecs=opus",
    "application/ogg",
    "audio/flac",
    "audio/ape",
    "audio/wavpack",
    "audio/amr",
    "application/pdf",
    "application/x-elf",
    "application/x-mach-binary",
    "application/x-msdownload",
    "application/x-shockwave-flash",
    "application/rtf",
    "application/wasm",
    "font/woff",
    "font/woff2",
    "application/vnd.ms-fontobject",
    "font/ttf",
    "font/otf",
    "font/collection",
    "image/x-icon",
    "video/x-flv",
    "application/postscript",
    "application/eps",
    "application/x-xz",
    "application/x-sqlite3",
    "application/x-nintendo-nes-rom",
    "application/x-google-chrome-extension",
    "application/vnd.ms-cab-compressed",
    "application/x-deb",
    "application/x-unix-archive",
    "application/x-rpm",
    "application/x-compress",
    "application/x-lzip",
    "application/x-cfb",
    "application/x-mie",
    "application/mxf",
    "video/mp2t",
    "application/x-blender",
    "image/bpg",
    "image/j2c",
    "image/jp2",
    "image/jpx",
    "image/jpm",
    "image/mj2",
    "audio/aiff",
    "application/xml",
    "application/x-mobipocket-ebook",
    "image/heif",
    "image/heif-sequence",
    "image/heic",
    "image/heic-sequence",
    "image/icns",
    "image/ktx",
    "application/dicom",
    "audio/x-musepack",
    "text/calendar",
    "text/vcard",
    "text/vtt",
    "model/gltf-binary",
    "application/vnd.tcpdump.pcap",
    "audio/x-dsf",
    "application/x.ms.shortcut",
    "application/x.apple.alias",
    "audio/x-voc",
    "audio/vnd.dolby.dd-raw",
    "audio/x-m4a",
    "image/apng",
    "image/x-olympus-orf",
    "image/x-sony-arw",
    "image/x-adobe-dng",
    "image/x-nikon-nef",
    "image/x-panasonic-rw2",
    "image/x-fujifilm-raf",
    "video/x-m4v",
    "video/3gpp2",
    "application/x-esri-shape",
    "audio/aac",
    "audio/x-it",
    "audio/x-s3m",
    "audio/x-xm",
    "video/MP1S",
    "video/MP2P",
    "application/vnd.sketchup.skp",
    "image/avif",
    "application/x-lzh-compressed",
    "application/pgp-encrypted",
    "application/x-asar",
    "model/stl",
    "application/vnd.ms-htmlhelp",
    "model/3mf",
    "image/jxl",
    "application/zstd",
    "image/jls",
    "application/vnd.ms-outlook",
    "image/vnd.dwg",
    "application/vnd.apache.parquet",
    "application/java-vm",
    "application/x-arj",
    "application/x-cpio",
    "application/x-ace-compressed",
    "application/avro",
    "application/vnd.iccprofile",
    "application/x.autodesk.fbx",
    "application/vnd.visio",
    "application/vnd.android.package-archive",
    "application/vnd.google.draco",
    "application/x-lz4",
    "application/vnd.openxmlformats-officedocument.presentationml.template",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.template",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.template",
    "application/vnd.ms-excel.template.macroenabled.12",
    "application/vnd.oasis.opendocument.text-template",
    "application/vnd.oasis.opendocument.spreadsheet-template",
    "application/vnd.oasis.opendocument.presentation-template",
    "application/vnd.oasis.opendocument.graphics",
    "application/vnd.oasis.opendocument.graphics-template",
    "application/vnd.ms-excel.sheet.macroenabled.12",
    "application/vnd.ms-word.document.macroenabled.12",
    "application/vnd.ms-word.template.macroenabled.12",
    "application/vnd.ms-powerpoint.template.macroenabled.12",
    "application/vnd.ms-powerpoint.presentation.macroenabled.12",
    "application/java-archive",
    "application/vnd.rn-realmedia",
    "application/x-ms-regedit",
    "application/x-ft-windows-registry-hive"
  ];
});

// ../../../mcpdict-backend/node_modules/file-type/core.js
async function fileTypeFromBlob(blob, options) {
  return new FileTypeParser(options).fromBlob(blob);
}
function getFileTypeFromMimeType(mimeType) {
  switch (mimeType = mimeType.toLowerCase(), mimeType) {
    case "application/epub+zip":
      return {
        ext: "epub",
        mime: mimeType
      };
    case "application/vnd.oasis.opendocument.text":
      return {
        ext: "odt",
        mime: mimeType
      };
    case "application/vnd.oasis.opendocument.text-template":
      return {
        ext: "ott",
        mime: mimeType
      };
    case "application/vnd.oasis.opendocument.spreadsheet":
      return {
        ext: "ods",
        mime: mimeType
      };
    case "application/vnd.oasis.opendocument.spreadsheet-template":
      return {
        ext: "ots",
        mime: mimeType
      };
    case "application/vnd.oasis.opendocument.presentation":
      return {
        ext: "odp",
        mime: mimeType
      };
    case "application/vnd.oasis.opendocument.presentation-template":
      return {
        ext: "otp",
        mime: mimeType
      };
    case "application/vnd.oasis.opendocument.graphics":
      return {
        ext: "odg",
        mime: mimeType
      };
    case "application/vnd.oasis.opendocument.graphics-template":
      return {
        ext: "otg",
        mime: mimeType
      };
    case "application/vnd.openxmlformats-officedocument.presentationml.slideshow":
      return {
        ext: "ppsx",
        mime: mimeType
      };
    case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
      return {
        ext: "xlsx",
        mime: mimeType
      };
    case "application/vnd.ms-excel.sheet.macroenabled":
      return {
        ext: "xlsm",
        mime: "application/vnd.ms-excel.sheet.macroenabled.12"
      };
    case "application/vnd.openxmlformats-officedocument.spreadsheetml.template":
      return {
        ext: "xltx",
        mime: mimeType
      };
    case "application/vnd.ms-excel.template.macroenabled":
      return {
        ext: "xltm",
        mime: "application/vnd.ms-excel.template.macroenabled.12"
      };
    case "application/vnd.ms-powerpoint.slideshow.macroenabled":
      return {
        ext: "ppsm",
        mime: "application/vnd.ms-powerpoint.slideshow.macroenabled.12"
      };
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return {
        ext: "docx",
        mime: mimeType
      };
    case "application/vnd.ms-word.document.macroenabled":
      return {
        ext: "docm",
        mime: "application/vnd.ms-word.document.macroenabled.12"
      };
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.template":
      return {
        ext: "dotx",
        mime: mimeType
      };
    case "application/vnd.ms-word.template.macroenabledtemplate":
      return {
        ext: "dotm",
        mime: "application/vnd.ms-word.template.macroenabled.12"
      };
    case "application/vnd.openxmlformats-officedocument.presentationml.template":
      return {
        ext: "potx",
        mime: mimeType
      };
    case "application/vnd.ms-powerpoint.template.macroenabled":
      return {
        ext: "potm",
        mime: "application/vnd.ms-powerpoint.template.macroenabled.12"
      };
    case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
      return {
        ext: "pptx",
        mime: mimeType
      };
    case "application/vnd.ms-powerpoint.presentation.macroenabled":
      return {
        ext: "pptm",
        mime: "application/vnd.ms-powerpoint.presentation.macroenabled.12"
      };
    case "application/vnd.ms-visio.drawing":
      return {
        ext: "vsdx",
        mime: "application/vnd.visio"
      };
    case "application/vnd.ms-package.3dmanufacturing-3dmodel+xml":
      return {
        ext: "3mf",
        mime: "model/3mf"
      };
    default:
  }
}
function _check(buffer, headers, options) {
  options = {
    offset: 0,
    ...options
  };
  for (let [index, header] of headers.entries())
    if (options.mask) {
      if (header !== (options.mask[index] & buffer[index + options.offset]))
        return !1;
    } else if (header !== buffer[index + options.offset])
      return !1;
  return !0;
}

class FileTypeParser {
  constructor(options) {
    this.options = {
      mpegOffsetTolerance: 0,
      ...options
    }, this.detectors = [
      ...options?.customDetectors ?? [],
      { id: "core", detect: this.detectConfident },
      { id: "core.imprecise", detect: this.detectImprecise }
    ], this.tokenizerOptions = {
      abortSignal: options?.signal
    };
  }
  async fromTokenizer(tokenizer) {
    let initialPosition = tokenizer.position;
    for (let detector of this.detectors) {
      let fileType = await detector.detect(tokenizer);
      if (fileType)
        return fileType;
      if (initialPosition !== tokenizer.position)
        return;
    }
  }
  async fromBuffer(input) {
    if (!(input instanceof Uint8Array || input instanceof ArrayBuffer))
      throw TypeError(`Expected the \`input\` argument to be of type \`Uint8Array\` or \`ArrayBuffer\`, got \`${typeof input}\``);
    let buffer = input instanceof Uint8Array ? input : new Uint8Array(input);
    if (!(buffer?.length > 1))
      return;
    return this.fromTokenizer(fromBuffer(buffer, this.tokenizerOptions));
  }
  async fromBlob(blob) {
    let tokenizer = fromBlob(blob, this.tokenizerOptions);
    try {
      return await this.fromTokenizer(tokenizer);
    } finally {
      await tokenizer.close();
    }
  }
  async fromStream(stream) {
    let tokenizer = fromWebStream(stream, this.tokenizerOptions);
    try {
      return await this.fromTokenizer(tokenizer);
    } finally {
      await tokenizer.close();
    }
  }
  async toDetectionStream(stream, options) {
    let { sampleSize = reasonableDetectionSizeInBytes } = options, detectedFileType, firstChunk, reader = stream.getReader({ mode: "byob" });
    try {
      let { value: chunk, done } = await reader.read(new Uint8Array(sampleSize));
      if (firstChunk = chunk, !done && chunk)
        try {
          detectedFileType = await this.fromBuffer(chunk.subarray(0, sampleSize));
        } catch (error) {
          if (!(error instanceof EndOfStreamError))
            throw error;
          detectedFileType = void 0;
        }
      firstChunk = chunk;
    } finally {
      reader.releaseLock();
    }
    let transformStream = new TransformStream({
      async start(controller) {
        controller.enqueue(firstChunk);
      },
      transform(chunk, controller) {
        controller.enqueue(chunk);
      }
    }), newStream = stream.pipeThrough(transformStream);
    return newStream.fileType = detectedFileType, newStream;
  }
  check(header, options) {
    return _check(this.buffer, header, options);
  }
  checkString(header, options) {
    return this.check(stringToBytes(header, options?.encoding), options);
  }
  detectConfident = async (tokenizer) => {
    if (this.buffer = new Uint8Array(reasonableDetectionSizeInBytes), tokenizer.fileInfo.size === void 0)
      tokenizer.fileInfo.size = Number.MAX_SAFE_INTEGER;
    if (this.tokenizer = tokenizer, await tokenizer.peekBuffer(this.buffer, { length: 32, mayBeLess: !0 }), this.check([66, 77]))
      return {
        ext: "bmp",
        mime: "image/bmp"
      };
    if (this.check([11, 119]))
      return {
        ext: "ac3",
        mime: "audio/vnd.dolby.dd-raw"
      };
    if (this.check([120, 1]))
      return {
        ext: "dmg",
        mime: "application/x-apple-diskimage"
      };
    if (this.check([77, 90]))
      return {
        ext: "exe",
        mime: "application/x-msdownload"
      };
    if (this.check([37, 33])) {
      if (await tokenizer.peekBuffer(this.buffer, { length: 24, mayBeLess: !0 }), this.checkString("PS-Adobe-", { offset: 2 }) && this.checkString(" EPSF-", { offset: 14 }))
        return {
          ext: "eps",
          mime: "application/eps"
        };
      return {
        ext: "ps",
        mime: "application/postscript"
      };
    }
    if (this.check([31, 160]) || this.check([31, 157]))
      return {
        ext: "Z",
        mime: "application/x-compress"
      };
    if (this.check([199, 113]))
      return {
        ext: "cpio",
        mime: "application/x-cpio"
      };
    if (this.check([96, 234]))
      return {
        ext: "arj",
        mime: "application/x-arj"
      };
    if (this.check([239, 187, 191]))
      return this.tokenizer.ignore(3), this.detectConfident(tokenizer);
    if (this.check([71, 73, 70]))
      return {
        ext: "gif",
        mime: "image/gif"
      };
    if (this.check([73, 73, 188]))
      return {
        ext: "jxr",
        mime: "image/vnd.ms-photo"
      };
    if (this.check([31, 139, 8])) {
      let stream = new GzipHandler(tokenizer).inflate(), shouldCancelStream = !0;
      try {
        let compressedFileType;
        try {
          compressedFileType = await this.fromStream(stream);
        } catch {
          shouldCancelStream = !1;
        }
        if (compressedFileType && compressedFileType.ext === "tar")
          return {
            ext: "tar.gz",
            mime: "application/gzip"
          };
      } finally {
        if (shouldCancelStream)
          await stream.cancel();
      }
      return {
        ext: "gz",
        mime: "application/gzip"
      };
    }
    if (this.check([66, 90, 104]))
      return {
        ext: "bz2",
        mime: "application/x-bzip2"
      };
    if (this.checkString("ID3")) {
      await tokenizer.ignore(6);
      let id3HeaderLength = await tokenizer.readToken(uint32SyncSafeToken);
      if (tokenizer.position + id3HeaderLength > tokenizer.fileInfo.size)
        return {
          ext: "mp3",
          mime: "audio/mpeg"
        };
      return await tokenizer.ignore(id3HeaderLength), this.fromTokenizer(tokenizer);
    }
    if (this.checkString("MP+"))
      return {
        ext: "mpc",
        mime: "audio/x-musepack"
      };
    if ((this.buffer[0] === 67 || this.buffer[0] === 70) && this.check([87, 83], { offset: 1 }))
      return {
        ext: "swf",
        mime: "application/x-shockwave-flash"
      };
    if (this.check([255, 216, 255])) {
      if (this.check([247], { offset: 3 }))
        return {
          ext: "jls",
          mime: "image/jls"
        };
      return {
        ext: "jpg",
        mime: "image/jpeg"
      };
    }
    if (this.check([79, 98, 106, 1]))
      return {
        ext: "avro",
        mime: "application/avro"
      };
    if (this.checkString("FLIF"))
      return {
        ext: "flif",
        mime: "image/flif"
      };
    if (this.checkString("8BPS"))
      return {
        ext: "psd",
        mime: "image/vnd.adobe.photoshop"
      };
    if (this.checkString("MPCK"))
      return {
        ext: "mpc",
        mime: "audio/x-musepack"
      };
    if (this.checkString("FORM"))
      return {
        ext: "aif",
        mime: "audio/aiff"
      };
    if (this.checkString("icns", { offset: 0 }))
      return {
        ext: "icns",
        mime: "image/icns"
      };
    if (this.check([80, 75, 3, 4])) {
      let fileType;
      return await new ZipHandler(tokenizer).unzip((zipHeader) => {
        switch (zipHeader.filename) {
          case "META-INF/mozilla.rsa":
            return fileType = {
              ext: "xpi",
              mime: "application/x-xpinstall"
            }, {
              stop: !0
            };
          case "META-INF/MANIFEST.MF":
            return fileType = {
              ext: "jar",
              mime: "application/java-archive"
            }, {
              stop: !0
            };
          case "mimetype":
            return {
              async handler(fileData) {
                let mimeType = new TextDecoder("utf-8").decode(fileData).trim();
                fileType = getFileTypeFromMimeType(mimeType);
              },
              stop: !0
            };
          case "[Content_Types].xml":
            return {
              async handler(fileData) {
                let xmlContent = new TextDecoder("utf-8").decode(fileData), endPos = xmlContent.indexOf('.main+xml"');
                if (endPos === -1) {
                  if (xmlContent.includes('ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"'))
                    fileType = getFileTypeFromMimeType("application/vnd.ms-package.3dmanufacturing-3dmodel+xml");
                } else {
                  xmlContent = xmlContent.slice(0, Math.max(0, endPos));
                  let firstPos = xmlContent.lastIndexOf('"'), mimeType = xmlContent.slice(Math.max(0, firstPos + 1));
                  fileType = getFileTypeFromMimeType(mimeType);
                }
              },
              stop: !0
            };
          default:
            if (/classes\d*\.dex/.test(zipHeader.filename))
              return fileType = {
                ext: "apk",
                mime: "application/vnd.android.package-archive"
              }, { stop: !0 };
            return {};
        }
      }).catch((error) => {
        if (!(error instanceof EndOfStreamError))
          throw error;
      }), fileType ?? {
        ext: "zip",
        mime: "application/zip"
      };
    }
    if (this.checkString("OggS")) {
      await tokenizer.ignore(28);
      let type = new Uint8Array(8);
      if (await tokenizer.readBuffer(type), _check(type, [79, 112, 117, 115, 72, 101, 97, 100]))
        return {
          ext: "opus",
          mime: "audio/ogg; codecs=opus"
        };
      if (_check(type, [128, 116, 104, 101, 111, 114, 97]))
        return {
          ext: "ogv",
          mime: "video/ogg"
        };
      if (_check(type, [1, 118, 105, 100, 101, 111, 0]))
        return {
          ext: "ogm",
          mime: "video/ogg"
        };
      if (_check(type, [127, 70, 76, 65, 67]))
        return {
          ext: "oga",
          mime: "audio/ogg"
        };
      if (_check(type, [83, 112, 101, 101, 120, 32, 32]))
        return {
          ext: "spx",
          mime: "audio/ogg"
        };
      if (_check(type, [1, 118, 111, 114, 98, 105, 115]))
        return {
          ext: "ogg",
          mime: "audio/ogg"
        };
      return {
        ext: "ogx",
        mime: "application/ogg"
      };
    }
    if (this.check([80, 75]) && (this.buffer[2] === 3 || this.buffer[2] === 5 || this.buffer[2] === 7) && (this.buffer[3] === 4 || this.buffer[3] === 6 || this.buffer[3] === 8))
      return {
        ext: "zip",
        mime: "application/zip"
      };
    if (this.checkString("MThd"))
      return {
        ext: "mid",
        mime: "audio/midi"
      };
    if (this.checkString("wOFF") && (this.check([0, 1, 0, 0], { offset: 4 }) || this.checkString("OTTO", { offset: 4 })))
      return {
        ext: "woff",
        mime: "font/woff"
      };
    if (this.checkString("wOF2") && (this.check([0, 1, 0, 0], { offset: 4 }) || this.checkString("OTTO", { offset: 4 })))
      return {
        ext: "woff2",
        mime: "font/woff2"
      };
    if (this.check([212, 195, 178, 161]) || this.check([161, 178, 195, 212]))
      return {
        ext: "pcap",
        mime: "application/vnd.tcpdump.pcap"
      };
    if (this.checkString("DSD "))
      return {
        ext: "dsf",
        mime: "audio/x-dsf"
      };
    if (this.checkString("LZIP"))
      return {
        ext: "lz",
        mime: "application/x-lzip"
      };
    if (this.checkString("fLaC"))
      return {
        ext: "flac",
        mime: "audio/flac"
      };
    if (this.check([66, 80, 71, 251]))
      return {
        ext: "bpg",
        mime: "image/bpg"
      };
    if (this.checkString("wvpk"))
      return {
        ext: "wv",
        mime: "audio/wavpack"
      };
    if (this.checkString("%PDF"))
      return {
        ext: "pdf",
        mime: "application/pdf"
      };
    if (this.check([0, 97, 115, 109]))
      return {
        ext: "wasm",
        mime: "application/wasm"
      };
    if (this.check([73, 73])) {
      let fileType = await this.readTiffHeader(!1);
      if (fileType)
        return fileType;
    }
    if (this.check([77, 77])) {
      let fileType = await this.readTiffHeader(!0);
      if (fileType)
        return fileType;
    }
    if (this.checkString("MAC "))
      return {
        ext: "ape",
        mime: "audio/ape"
      };
    if (this.check([26, 69, 223, 163])) {
      async function readField() {
        let msb = await tokenizer.peekNumber(UINT8), mask = 128, ic = 0;
        while ((msb & mask) === 0 && mask !== 0)
          ++ic, mask >>= 1;
        let id = new Uint8Array(ic + 1);
        return await tokenizer.readBuffer(id), id;
      }
      async function readElement() {
        let idField = await readField(), lengthField = await readField();
        lengthField[0] ^= 128 >> lengthField.length - 1;
        let nrLength = Math.min(6, lengthField.length), idView = new DataView(idField.buffer), lengthView = new DataView(lengthField.buffer, lengthField.length - nrLength, nrLength);
        return {
          id: getUintBE(idView),
          len: getUintBE(lengthView)
        };
      }
      async function readChildren(children) {
        while (children > 0) {
          let element = await readElement();
          if (element.id === 17026)
            return (await tokenizer.readToken(new StringType2(element.len))).replaceAll(/\00.*$/g, "");
          await tokenizer.ignore(element.len), --children;
        }
      }
      let re = await readElement();
      switch (await readChildren(re.len)) {
        case "webm":
          return {
            ext: "webm",
            mime: "video/webm"
          };
        case "matroska":
          return {
            ext: "mkv",
            mime: "video/matroska"
          };
        default:
          return;
      }
    }
    if (this.checkString("SQLi"))
      return {
        ext: "sqlite",
        mime: "application/x-sqlite3"
      };
    if (this.check([78, 69, 83, 26]))
      return {
        ext: "nes",
        mime: "application/x-nintendo-nes-rom"
      };
    if (this.checkString("Cr24"))
      return {
        ext: "crx",
        mime: "application/x-google-chrome-extension"
      };
    if (this.checkString("MSCF") || this.checkString("ISc("))
      return {
        ext: "cab",
        mime: "application/vnd.ms-cab-compressed"
      };
    if (this.check([237, 171, 238, 219]))
      return {
        ext: "rpm",
        mime: "application/x-rpm"
      };
    if (this.check([197, 208, 211, 198]))
      return {
        ext: "eps",
        mime: "application/eps"
      };
    if (this.check([40, 181, 47, 253]))
      return {
        ext: "zst",
        mime: "application/zstd"
      };
    if (this.check([127, 69, 76, 70]))
      return {
        ext: "elf",
        mime: "application/x-elf"
      };
    if (this.check([33, 66, 68, 78]))
      return {
        ext: "pst",
        mime: "application/vnd.ms-outlook"
      };
    if (this.checkString("PAR1") || this.checkString("PARE"))
      return {
        ext: "parquet",
        mime: "application/vnd.apache.parquet"
      };
    if (this.checkString("ttcf"))
      return {
        ext: "ttc",
        mime: "font/collection"
      };
    if (this.check([207, 250, 237, 254]))
      return {
        ext: "macho",
        mime: "application/x-mach-binary"
      };
    if (this.check([4, 34, 77, 24]))
      return {
        ext: "lz4",
        mime: "application/x-lz4"
      };
    if (this.checkString("regf"))
      return {
        ext: "dat",
        mime: "application/x-ft-windows-registry-hive"
      };
    if (this.check([79, 84, 84, 79, 0]))
      return {
        ext: "otf",
        mime: "font/otf"
      };
    if (this.checkString("#!AMR"))
      return {
        ext: "amr",
        mime: "audio/amr"
      };
    if (this.checkString("{\\rtf"))
      return {
        ext: "rtf",
        mime: "application/rtf"
      };
    if (this.check([70, 76, 86, 1]))
      return {
        ext: "flv",
        mime: "video/x-flv"
      };
    if (this.checkString("IMPM"))
      return {
        ext: "it",
        mime: "audio/x-it"
      };
    if (this.checkString("-lh0-", { offset: 2 }) || this.checkString("-lh1-", { offset: 2 }) || this.checkString("-lh2-", { offset: 2 }) || this.checkString("-lh3-", { offset: 2 }) || this.checkString("-lh4-", { offset: 2 }) || this.checkString("-lh5-", { offset: 2 }) || this.checkString("-lh6-", { offset: 2 }) || this.checkString("-lh7-", { offset: 2 }) || this.checkString("-lzs-", { offset: 2 }) || this.checkString("-lz4-", { offset: 2 }) || this.checkString("-lz5-", { offset: 2 }) || this.checkString("-lhd-", { offset: 2 }))
      return {
        ext: "lzh",
        mime: "application/x-lzh-compressed"
      };
    if (this.check([0, 0, 1, 186])) {
      if (this.check([33], { offset: 4, mask: [241] }))
        return {
          ext: "mpg",
          mime: "video/MP1S"
        };
      if (this.check([68], { offset: 4, mask: [196] }))
        return {
          ext: "mpg",
          mime: "video/MP2P"
        };
    }
    if (this.checkString("ITSF"))
      return {
        ext: "chm",
        mime: "application/vnd.ms-htmlhelp"
      };
    if (this.check([202, 254, 186, 190]))
      return {
        ext: "class",
        mime: "application/java-vm"
      };
    if (this.checkString(".RMF"))
      return {
        ext: "rm",
        mime: "application/vnd.rn-realmedia"
      };
    if (this.checkString("DRACO"))
      return {
        ext: "drc",
        mime: "application/vnd.google.draco"
      };
    if (this.check([253, 55, 122, 88, 90, 0]))
      return {
        ext: "xz",
        mime: "application/x-xz"
      };
    if (this.checkString("<?xml "))
      return {
        ext: "xml",
        mime: "application/xml"
      };
    if (this.check([55, 122, 188, 175, 39, 28]))
      return {
        ext: "7z",
        mime: "application/x-7z-compressed"
      };
    if (this.check([82, 97, 114, 33, 26, 7]) && (this.buffer[6] === 0 || this.buffer[6] === 1))
      return {
        ext: "rar",
        mime: "application/x-rar-compressed"
      };
    if (this.checkString("solid "))
      return {
        ext: "stl",
        mime: "model/stl"
      };
    if (this.checkString("AC")) {
      let version = new StringType2(4, "latin1").get(this.buffer, 2);
      if (version.match("^d*") && version >= 1000 && version <= 1050)
        return {
          ext: "dwg",
          mime: "image/vnd.dwg"
        };
    }
    if (this.checkString("070707"))
      return {
        ext: "cpio",
        mime: "application/x-cpio"
      };
    if (this.checkString("BLENDER"))
      return {
        ext: "blend",
        mime: "application/x-blender"
      };
    if (this.checkString("!<arch>")) {
      if (await tokenizer.ignore(8), await tokenizer.readToken(new StringType2(13, "ascii")) === "debian-binary")
        return {
          ext: "deb",
          mime: "application/x-deb"
        };
      return {
        ext: "ar",
        mime: "application/x-unix-archive"
      };
    }
    if (this.checkString("WEBVTT") && [`
`, "\r", "\t", " ", "\x00"].some((char7) => this.checkString(char7, { offset: 6 })))
      return {
        ext: "vtt",
        mime: "text/vtt"
      };
    if (this.check([137, 80, 78, 71, 13, 10, 26, 10])) {
      await tokenizer.ignore(8);
      async function readChunkHeader() {
        return {
          length: await tokenizer.readToken(INT32_BE),
          type: await tokenizer.readToken(new StringType2(4, "latin1"))
        };
      }
      do {
        let chunk = await readChunkHeader();
        if (chunk.length < 0)
          return;
        switch (chunk.type) {
          case "IDAT":
            return {
              ext: "png",
              mime: "image/png"
            };
          case "acTL":
            return {
              ext: "apng",
              mime: "image/apng"
            };
          default:
            await tokenizer.ignore(chunk.length + 4);
        }
      } while (tokenizer.position + 8 < tokenizer.fileInfo.size);
      return {
        ext: "png",
        mime: "image/png"
      };
    }
    if (this.check([65, 82, 82, 79, 87, 49, 0, 0]))
      return {
        ext: "arrow",
        mime: "application/vnd.apache.arrow.file"
      };
    if (this.check([103, 108, 84, 70, 2, 0, 0, 0]))
      return {
        ext: "glb",
        mime: "model/gltf-binary"
      };
    if (this.check([102, 114, 101, 101], { offset: 4 }) || this.check([109, 100, 97, 116], { offset: 4 }) || this.check([109, 111, 111, 118], { offset: 4 }) || this.check([119, 105, 100, 101], { offset: 4 }))
      return {
        ext: "mov",
        mime: "video/quicktime"
      };
    if (this.check([73, 73, 82, 79, 8, 0, 0, 0, 24]))
      return {
        ext: "orf",
        mime: "image/x-olympus-orf"
      };
    if (this.checkString("gimp xcf "))
      return {
        ext: "xcf",
        mime: "image/x-xcf"
      };
    if (this.checkString("ftyp", { offset: 4 }) && (this.buffer[8] & 96) !== 0) {
      let brandMajor = new StringType2(4, "latin1").get(this.buffer, 8).replace("\x00", " ").trim();
      switch (brandMajor) {
        case "avif":
        case "avis":
          return { ext: "avif", mime: "image/avif" };
        case "mif1":
          return { ext: "heic", mime: "image/heif" };
        case "msf1":
          return { ext: "heic", mime: "image/heif-sequence" };
        case "heic":
        case "heix":
          return { ext: "heic", mime: "image/heic" };
        case "hevc":
        case "hevx":
          return { ext: "heic", mime: "image/heic-sequence" };
        case "qt":
          return { ext: "mov", mime: "video/quicktime" };
        case "M4V":
        case "M4VH":
        case "M4VP":
          return { ext: "m4v", mime: "video/x-m4v" };
        case "M4P":
          return { ext: "m4p", mime: "video/mp4" };
        case "M4B":
          return { ext: "m4b", mime: "audio/mp4" };
        case "M4A":
          return { ext: "m4a", mime: "audio/x-m4a" };
        case "F4V":
          return { ext: "f4v", mime: "video/mp4" };
        case "F4P":
          return { ext: "f4p", mime: "video/mp4" };
        case "F4A":
          return { ext: "f4a", mime: "audio/mp4" };
        case "F4B":
          return { ext: "f4b", mime: "audio/mp4" };
        case "crx":
          return { ext: "cr3", mime: "image/x-canon-cr3" };
        default:
          if (brandMajor.startsWith("3g")) {
            if (brandMajor.startsWith("3g2"))
              return { ext: "3g2", mime: "video/3gpp2" };
            return { ext: "3gp", mime: "video/3gpp" };
          }
          return { ext: "mp4", mime: "video/mp4" };
      }
    }
    if (this.checkString(`REGEDIT4\r
`))
      return {
        ext: "reg",
        mime: "application/x-ms-regedit"
      };
    if (this.check([82, 73, 70, 70])) {
      if (this.checkString("WEBP", { offset: 8 }))
        return {
          ext: "webp",
          mime: "image/webp"
        };
      if (this.check([65, 86, 73], { offset: 8 }))
        return {
          ext: "avi",
          mime: "video/vnd.avi"
        };
      if (this.check([87, 65, 86, 69], { offset: 8 }))
        return {
          ext: "wav",
          mime: "audio/wav"
        };
      if (this.check([81, 76, 67, 77], { offset: 8 }))
        return {
          ext: "qcp",
          mime: "audio/qcelp"
        };
    }
    if (this.check([73, 73, 85, 0, 24, 0, 0, 0, 136, 231, 116, 216]))
      return {
        ext: "rw2",
        mime: "image/x-panasonic-rw2"
      };
    if (this.check([48, 38, 178, 117, 142, 102, 207, 17, 166, 217])) {
      async function readHeader() {
        let guid = new Uint8Array(16);
        return await tokenizer.readBuffer(guid), {
          id: guid,
          size: Number(await tokenizer.readToken(UINT64_LE))
        };
      }
      await tokenizer.ignore(30);
      while (tokenizer.position + 24 < tokenizer.fileInfo.size) {
        let header = await readHeader(), payload = header.size - 24;
        if (_check(header.id, [145, 7, 220, 183, 183, 169, 207, 17, 142, 230, 0, 192, 12, 32, 83, 101])) {
          let typeId = new Uint8Array(16);
          if (payload -= await tokenizer.readBuffer(typeId), _check(typeId, [64, 158, 105, 248, 77, 91, 207, 17, 168, 253, 0, 128, 95, 92, 68, 43]))
            return {
              ext: "asf",
              mime: "audio/x-ms-asf"
            };
          if (_check(typeId, [192, 239, 25, 188, 77, 91, 207, 17, 168, 253, 0, 128, 95, 92, 68, 43]))
            return {
              ext: "asf",
              mime: "video/x-ms-asf"
            };
          break;
        }
        await tokenizer.ignore(payload);
      }
      return {
        ext: "asf",
        mime: "application/vnd.ms-asf"
      };
    }
    if (this.check([171, 75, 84, 88, 32, 49, 49, 187, 13, 10, 26, 10]))
      return {
        ext: "ktx",
        mime: "image/ktx"
      };
    if ((this.check([126, 16, 4]) || this.check([126, 24, 4])) && this.check([48, 77, 73, 69], { offset: 4 }))
      return {
        ext: "mie",
        mime: "application/x-mie"
      };
    if (this.check([39, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], { offset: 2 }))
      return {
        ext: "shp",
        mime: "application/x-esri-shape"
      };
    if (this.check([255, 79, 255, 81]))
      return {
        ext: "j2c",
        mime: "image/j2c"
      };
    if (this.check([0, 0, 0, 12, 106, 80, 32, 32, 13, 10, 135, 10]))
      switch (await tokenizer.ignore(20), await tokenizer.readToken(new StringType2(4, "ascii"))) {
        case "jp2 ":
          return {
            ext: "jp2",
            mime: "image/jp2"
          };
        case "jpx ":
          return {
            ext: "jpx",
            mime: "image/jpx"
          };
        case "jpm ":
          return {
            ext: "jpm",
            mime: "image/jpm"
          };
        case "mjp2":
          return {
            ext: "mj2",
            mime: "image/mj2"
          };
        default:
          return;
      }
    if (this.check([255, 10]) || this.check([0, 0, 0, 12, 74, 88, 76, 32, 13, 10, 135, 10]))
      return {
        ext: "jxl",
        mime: "image/jxl"
      };
    if (this.check([254, 255])) {
      if (this.checkString("<?xml ", { offset: 2, encoding: "utf-16be" }))
        return {
          ext: "xml",
          mime: "application/xml"
        };
      return;
    }
    if (this.check([208, 207, 17, 224, 161, 177, 26, 225]))
      return {
        ext: "cfb",
        mime: "application/x-cfb"
      };
    if (await tokenizer.peekBuffer(this.buffer, { length: Math.min(256, tokenizer.fileInfo.size), mayBeLess: !0 }), this.check([97, 99, 115, 112], { offset: 36 }))
      return {
        ext: "icc",
        mime: "application/vnd.iccprofile"
      };
    if (this.checkString("**ACE", { offset: 7 }) && this.checkString("**", { offset: 12 }))
      return {
        ext: "ace",
        mime: "application/x-ace-compressed"
      };
    if (this.checkString("BEGIN:")) {
      if (this.checkString("VCARD", { offset: 6 }))
        return {
          ext: "vcf",
          mime: "text/vcard"
        };
      if (this.checkString("VCALENDAR", { offset: 6 }))
        return {
          ext: "ics",
          mime: "text/calendar"
        };
    }
    if (this.checkString("FUJIFILMCCD-RAW"))
      return {
        ext: "raf",
        mime: "image/x-fujifilm-raf"
      };
    if (this.checkString("Extended Module:"))
      return {
        ext: "xm",
        mime: "audio/x-xm"
      };
    if (this.checkString("Creative Voice File"))
      return {
        ext: "voc",
        mime: "audio/x-voc"
      };
    if (this.check([4, 0, 0, 0]) && this.buffer.length >= 16) {
      let jsonSize = new DataView(this.buffer.buffer).getUint32(12, !0);
      if (jsonSize > 12 && this.buffer.length >= jsonSize + 16)
        try {
          let header = (/* @__PURE__ */ new TextDecoder()).decode(this.buffer.subarray(16, jsonSize + 16));
          if (JSON.parse(header).files)
            return {
              ext: "asar",
              mime: "application/x-asar"
            };
        } catch {}
    }
    if (this.check([6, 14, 43, 52, 2, 5, 1, 1, 13, 1, 2, 1, 1, 2]))
      return {
        ext: "mxf",
        mime: "application/mxf"
      };
    if (this.checkString("SCRM", { offset: 44 }))
      return {
        ext: "s3m",
        mime: "audio/x-s3m"
      };
    if (this.check([71]) && this.check([71], { offset: 188 }))
      return {
        ext: "mts",
        mime: "video/mp2t"
      };
    if (this.check([71], { offset: 4 }) && this.check([71], { offset: 196 }))
      return {
        ext: "mts",
        mime: "video/mp2t"
      };
    if (this.check([66, 79, 79, 75, 77, 79, 66, 73], { offset: 60 }))
      return {
        ext: "mobi",
        mime: "application/x-mobipocket-ebook"
      };
    if (this.check([68, 73, 67, 77], { offset: 128 }))
      return {
        ext: "dcm",
        mime: "application/dicom"
      };
    if (this.check([76, 0, 0, 0, 1, 20, 2, 0, 0, 0, 0, 0, 192, 0, 0, 0, 0, 0, 0, 70]))
      return {
        ext: "lnk",
        mime: "application/x.ms.shortcut"
      };
    if (this.check([98, 111, 111, 107, 0, 0, 0, 0, 109, 97, 114, 107, 0, 0, 0, 0]))
      return {
        ext: "alias",
        mime: "application/x.apple.alias"
      };
    if (this.checkString("Kaydara FBX Binary  \x00"))
      return {
        ext: "fbx",
        mime: "application/x.autodesk.fbx"
      };
    if (this.check([76, 80], { offset: 34 }) && (this.check([0, 0, 1], { offset: 8 }) || this.check([1, 0, 2], { offset: 8 }) || this.check([2, 0, 2], { offset: 8 })))
      return {
        ext: "eot",
        mime: "application/vnd.ms-fontobject"
      };
    if (this.check([6, 6, 237, 245, 216, 29, 70, 229, 189, 49, 239, 231, 254, 116, 183, 29]))
      return {
        ext: "indd",
        mime: "application/x-indesign"
      };
    if (await tokenizer.peekBuffer(this.buffer, { length: Math.min(512, tokenizer.fileInfo.size), mayBeLess: !0 }), this.checkString("ustar", { offset: 257 }) && (this.checkString("\x00", { offset: 262 }) || this.checkString(" ", { offset: 262 })) || this.check([0, 0, 0, 0, 0, 0], { offset: 257 }) && tarHeaderChecksumMatches(this.buffer))
      return {
        ext: "tar",
        mime: "application/x-tar"
      };
    if (this.check([255, 254])) {
      if (this.checkString("<?xml ", { offset: 2, encoding: "utf-16le" }))
        return {
          ext: "xml",
          mime: "application/xml"
        };
      if (this.check([255, 14], { offset: 2 }) && this.checkString("SketchUp Model", { offset: 4, encoding: "utf-16le" }))
        return {
          ext: "skp",
          mime: "application/vnd.sketchup.skp"
        };
      if (this.checkString(`Windows Registry Editor Version 5.00\r
`, { offset: 2, encoding: "utf-16le" }))
        return {
          ext: "reg",
          mime: "application/x-ms-regedit"
        };
      return;
    }
    if (this.checkString("-----BEGIN PGP MESSAGE-----"))
      return {
        ext: "pgp",
        mime: "application/pgp-encrypted"
      };
  };
  detectImprecise = async (tokenizer) => {
    if (this.buffer = new Uint8Array(reasonableDetectionSizeInBytes), await tokenizer.peekBuffer(this.buffer, { length: Math.min(8, tokenizer.fileInfo.size), mayBeLess: !0 }), this.check([0, 0, 1, 186]) || this.check([0, 0, 1, 179]))
      return {
        ext: "mpg",
        mime: "video/mpeg"
      };
    if (this.check([0, 1, 0, 0, 0]))
      return {
        ext: "ttf",
        mime: "font/ttf"
      };
    if (this.check([0, 0, 1, 0]))
      return {
        ext: "ico",
        mime: "image/x-icon"
      };
    if (this.check([0, 0, 2, 0]))
      return {
        ext: "cur",
        mime: "image/x-icon"
      };
    if (await tokenizer.peekBuffer(this.buffer, { length: Math.min(2 + this.options.mpegOffsetTolerance, tokenizer.fileInfo.size), mayBeLess: !0 }), this.buffer.length >= 2 + this.options.mpegOffsetTolerance)
      for (let depth = 0;depth <= this.options.mpegOffsetTolerance; ++depth) {
        let type = this.scanMpeg(depth);
        if (type)
          return type;
      }
  };
  async readTiffTag(bigEndian) {
    let tagId = await this.tokenizer.readToken(bigEndian ? UINT16_BE : UINT16_LE);
    switch (this.tokenizer.ignore(10), tagId) {
      case 50341:
        return {
          ext: "arw",
          mime: "image/x-sony-arw"
        };
      case 50706:
        return {
          ext: "dng",
          mime: "image/x-adobe-dng"
        };
      default:
    }
  }
  async readTiffIFD(bigEndian) {
    let numberOfTags = await this.tokenizer.readToken(bigEndian ? UINT16_BE : UINT16_LE);
    for (let n = 0;n < numberOfTags; ++n) {
      let fileType = await this.readTiffTag(bigEndian);
      if (fileType)
        return fileType;
    }
  }
  async readTiffHeader(bigEndian) {
    let version = (bigEndian ? UINT16_BE : UINT16_LE).get(this.buffer, 2), ifdOffset = (bigEndian ? UINT32_BE : UINT32_LE).get(this.buffer, 4);
    if (version === 42) {
      if (ifdOffset >= 6) {
        if (this.checkString("CR", { offset: 8 }))
          return {
            ext: "cr2",
            mime: "image/x-canon-cr2"
          };
        if (ifdOffset >= 8) {
          let someId1 = (bigEndian ? UINT16_BE : UINT16_LE).get(this.buffer, 8), someId2 = (bigEndian ? UINT16_BE : UINT16_LE).get(this.buffer, 10);
          if (someId1 === 28 && someId2 === 254 || someId1 === 31 && someId2 === 11)
            return {
              ext: "nef",
              mime: "image/x-nikon-nef"
            };
        }
      }
      return await this.tokenizer.ignore(ifdOffset), await this.readTiffIFD(bigEndian) ?? {
        ext: "tif",
        mime: "image/tiff"
      };
    }
    if (version === 43)
      return {
        ext: "tif",
        mime: "image/tiff"
      };
  }
  scanMpeg(offset) {
    if (this.check([255, 224], { offset, mask: [255, 224] })) {
      if (this.check([16], { offset: offset + 1, mask: [22] })) {
        if (this.check([8], { offset: offset + 1, mask: [8] }))
          return {
            ext: "aac",
            mime: "audio/aac"
          };
        return {
          ext: "aac",
          mime: "audio/aac"
        };
      }
      if (this.check([2], { offset: offset + 1, mask: [6] }))
        return {
          ext: "mp3",
          mime: "audio/mpeg"
        };
      if (this.check([4], { offset: offset + 1, mask: [6] }))
        return {
          ext: "mp2",
          mime: "audio/mpeg"
        };
      if (this.check([6], { offset: offset + 1, mask: [6] }))
        return {
          ext: "mp1",
          mime: "audio/mpeg"
        };
    }
  }
}
var reasonableDetectionSizeInBytes = 4100, supportedExtensions, supportedMimeTypes;
var init_core2 = __esm(() => {
  init_lib3();
  init_core();
  init_lib4();
  init_uint8array_extras();
  init_util();
  init_supported();
  supportedExtensions = new Set(extensions), supportedMimeTypes = new Set(mimeTypes);
});

// ../../../mcpdict-backend/node_modules/file-type/index.js
var init_file_type = __esm(() => {
  init_lib();
  init_core2();
});

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/type/type.mjs
var exports_type3 = {};
__export(exports_type3, {
  Any: () => Any,
  Argument: () => Argument,
  Array: () => Array2,
  AsyncIterator: () => AsyncIterator,
  Awaited: () => Awaited,
  BigInt: () => BigInt2,
  Boolean: () => Boolean2,
  Capitalize: () => Capitalize,
  Composite: () => Composite,
  Const: () => Const,
  Constructor: () => Constructor,
  ConstructorParameters: () => ConstructorParameters,
  Date: () => Date2,
  Enum: () => Enum,
  Exclude: () => Exclude,
  Extends: () => Extends,
  Extract: () => Extract,
  Function: () => Function2,
  Index: () => Index,
  InstanceType: () => InstanceType,
  Instantiate: () => Instantiate,
  Integer: () => Integer,
  Intersect: () => Intersect,
  Iterator: () => Iterator,
  KeyOf: () => KeyOf,
  Literal: () => Literal,
  Lowercase: () => Lowercase,
  Mapped: () => Mapped,
  Module: () => Module,
  Never: () => Never,
  Not: () => Not2,
  Null: () => Null,
  Number: () => Number2,
  Object: () => Object2,
  Omit: () => Omit,
  Optional: () => Optional,
  Parameters: () => Parameters,
  Partial: () => Partial,
  Pick: () => Pick,
  Promise: () => Promise2,
  Readonly: () => Readonly,
  ReadonlyOptional: () => ReadonlyOptional,
  Record: () => Record,
  Recursive: () => Recursive,
  Ref: () => Ref,
  RegExp: () => RegExp2,
  Required: () => Required,
  Rest: () => Rest,
  ReturnType: () => ReturnType,
  String: () => String2,
  Symbol: () => Symbol2,
  TemplateLiteral: () => TemplateLiteral,
  Transform: () => Transform,
  Tuple: () => Tuple,
  Uint8Array: () => Uint8Array2,
  Uncapitalize: () => Uncapitalize,
  Undefined: () => Undefined,
  Union: () => Union,
  Unknown: () => Unknown,
  Unsafe: () => Unsafe,
  Uppercase: () => Uppercase,
  Void: () => Void
});

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/guard/value.mjs
function IsAsyncIterator(value) {
  return IsObject(value) && !IsArray(value) && !IsUint8Array(value) && Symbol.asyncIterator in value;
}
function IsArray(value) {
  return Array.isArray(value);
}
function IsBigInt(value) {
  return typeof value === "bigint";
}
function IsBoolean(value) {
  return typeof value === "boolean";
}
function IsDate(value) {
  return value instanceof globalThis.Date;
}
function IsFunction(value) {
  return typeof value === "function";
}
function IsIterator(value) {
  return IsObject(value) && !IsArray(value) && !IsUint8Array(value) && Symbol.iterator in value;
}
function IsNull(value) {
  return value === null;
}
function IsNumber(value) {
  return typeof value === "number";
}
function IsObject(value) {
  return typeof value === "object" && value !== null;
}
function IsRegExp(value) {
  return value instanceof globalThis.RegExp;
}
function IsString(value) {
  return typeof value === "string";
}
function IsSymbol(value) {
  return typeof value === "symbol";
}
function IsUint8Array(value) {
  return value instanceof globalThis.Uint8Array;
}
function IsUndefined(value) {
  return value === void 0;
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/clone/value.mjs
function ArrayType(value) {
  return value.map((value) => Visit(value));
}
function DateType(value) {
  return new Date(value.getTime());
}
function Uint8ArrayType(value) {
  return new Uint8Array(value);
}
function RegExpType(value) {
  return new RegExp(value.source, value.flags);
}
function ObjectType(value) {
  let result = {};
  for (let key of Object.getOwnPropertyNames(value))
    result[key] = Visit(value[key]);
  for (let key of Object.getOwnPropertySymbols(value))
    result[key] = Visit(value[key]);
  return result;
}
function Visit(value) {
  return IsArray(value) ? ArrayType(value) : IsDate(value) ? DateType(value) : IsUint8Array(value) ? Uint8ArrayType(value) : IsRegExp(value) ? RegExpType(value) : IsObject(value) ? ObjectType(value) : value;
}
function Clone(value) {
  return Visit(value);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/clone/type.mjs
function CloneType(schema, options) {
  return options === void 0 ? Clone(schema) : Clone({ ...options, ...schema });
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/value/guard/guard.mjs
function IsAsyncIterator2(value) {
  return IsObject2(value) && globalThis.Symbol.asyncIterator in value;
}
function IsIterator2(value) {
  return IsObject2(value) && globalThis.Symbol.iterator in value;
}
function IsPromise(value) {
  return value instanceof globalThis.Promise;
}
function IsDate2(value) {
  return value instanceof Date && globalThis.Number.isFinite(value.getTime());
}
function IsMap(value) {
  return value instanceof globalThis.Map;
}
function IsSet(value) {
  return value instanceof globalThis.Set;
}
function IsTypedArray(value) {
  return globalThis.ArrayBuffer.isView(value);
}
function IsUint8Array2(value) {
  return value instanceof globalThis.Uint8Array;
}
function HasPropertyKey(value, key) {
  return key in value;
}
function IsObject2(value) {
  return value !== null && typeof value === "object";
}
function IsArray2(value) {
  return globalThis.Array.isArray(value) && !globalThis.ArrayBuffer.isView(value);
}
function IsUndefined2(value) {
  return value === void 0;
}
function IsNull2(value) {
  return value === null;
}
function IsBoolean2(value) {
  return typeof value === "boolean";
}
function IsNumber2(value) {
  return typeof value === "number";
}
function IsInteger(value) {
  return globalThis.Number.isInteger(value);
}
function IsBigInt2(value) {
  return typeof value === "bigint";
}
function IsString2(value) {
  return typeof value === "string";
}
function IsFunction2(value) {
  return typeof value === "function";
}
function IsSymbol2(value) {
  return typeof value === "symbol";
}
function IsValueType(value) {
  return IsBigInt2(value) || IsBoolean2(value) || IsNull2(value) || IsNumber2(value) || IsString2(value) || IsSymbol2(value) || IsUndefined2(value);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/system/policy.mjs
var TypeSystemPolicy;
(function(TypeSystemPolicy) {
  TypeSystemPolicy.InstanceMode = "default", TypeSystemPolicy.ExactOptionalPropertyTypes = !1, TypeSystemPolicy.AllowArrayObject = !1, TypeSystemPolicy.AllowNaN = !1, TypeSystemPolicy.AllowNullVoid = !1;
  function IsExactOptionalProperty(value, key) {
    return TypeSystemPolicy.ExactOptionalPropertyTypes ? key in value : value[key] !== void 0;
  }
  TypeSystemPolicy.IsExactOptionalProperty = IsExactOptionalProperty;
  function IsObjectLike(value) {
    let isObject = IsObject2(value);
    return TypeSystemPolicy.AllowArrayObject ? isObject : isObject && !IsArray2(value);
  }
  TypeSystemPolicy.IsObjectLike = IsObjectLike;
  function IsRecordLike(value) {
    return IsObjectLike(value) && !(value instanceof Date) && !(value instanceof Uint8Array);
  }
  TypeSystemPolicy.IsRecordLike = IsRecordLike;
  function IsNumberLike(value) {
    return TypeSystemPolicy.AllowNaN ? IsNumber2(value) : Number.isFinite(value);
  }
  TypeSystemPolicy.IsNumberLike = IsNumberLike;
  function IsVoidLike(value) {
    let isUndefined = IsUndefined2(value);
    return TypeSystemPolicy.AllowNullVoid ? isUndefined || value === null : isUndefined;
  }
  TypeSystemPolicy.IsVoidLike = IsVoidLike;
})(TypeSystemPolicy || (TypeSystemPolicy = {}));

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/create/immutable.mjs
function ImmutableArray(value) {
  return globalThis.Object.freeze(value).map((value) => Immutable(value));
}
function ImmutableDate(value) {
  return value;
}
function ImmutableUint8Array(value) {
  return value;
}
function ImmutableRegExp(value) {
  return value;
}
function ImmutableObject(value) {
  let result = {};
  for (let key of Object.getOwnPropertyNames(value))
    result[key] = Immutable(value[key]);
  for (let key of Object.getOwnPropertySymbols(value))
    result[key] = Immutable(value[key]);
  return globalThis.Object.freeze(result);
}
function Immutable(value) {
  return IsArray(value) ? ImmutableArray(value) : IsDate(value) ? ImmutableDate(value) : IsUint8Array(value) ? ImmutableUint8Array(value) : IsRegExp(value) ? ImmutableRegExp(value) : IsObject(value) ? ImmutableObject(value) : value;
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/create/type.mjs
function CreateType(schema, options) {
  let result = options !== void 0 ? { ...options, ...schema } : schema;
  switch (TypeSystemPolicy.InstanceMode) {
    case "freeze":
      return Immutable(result);
    case "clone":
      return Clone(result);
    default:
      return result;
  }
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/error/error.mjs
class TypeBoxError extends Error {
  constructor(message) {
    super(message);
  }
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/symbols/symbols.mjs
var TransformKind = Symbol.for("TypeBox.Transform"), ReadonlyKind = Symbol.for("TypeBox.Readonly"), OptionalKind = Symbol.for("TypeBox.Optional"), Hint = Symbol.for("TypeBox.Hint"), Kind = Symbol.for("TypeBox.Kind");

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/guard/kind.mjs
function IsReadonly(value) {
  return IsObject(value) && value[ReadonlyKind] === "Readonly";
}
function IsOptional(value) {
  return IsObject(value) && value[OptionalKind] === "Optional";
}
function IsAny(value) {
  return IsKindOf(value, "Any");
}
function IsArgument(value) {
  return IsKindOf(value, "Argument");
}
function IsArray3(value) {
  return IsKindOf(value, "Array");
}
function IsAsyncIterator3(value) {
  return IsKindOf(value, "AsyncIterator");
}
function IsBigInt3(value) {
  return IsKindOf(value, "BigInt");
}
function IsBoolean3(value) {
  return IsKindOf(value, "Boolean");
}
function IsComputed(value) {
  return IsKindOf(value, "Computed");
}
function IsConstructor(value) {
  return IsKindOf(value, "Constructor");
}
function IsDate3(value) {
  return IsKindOf(value, "Date");
}
function IsFunction3(value) {
  return IsKindOf(value, "Function");
}
function IsInteger2(value) {
  return IsKindOf(value, "Integer");
}
function IsIntersect(value) {
  return IsKindOf(value, "Intersect");
}
function IsIterator3(value) {
  return IsKindOf(value, "Iterator");
}
function IsKindOf(value, kind) {
  return IsObject(value) && Kind in value && value[Kind] === kind;
}
function IsLiteralValue(value) {
  return IsBoolean(value) || IsNumber(value) || IsString(value);
}
function IsLiteral(value) {
  return IsKindOf(value, "Literal");
}
function IsMappedKey(value) {
  return IsKindOf(value, "MappedKey");
}
function IsMappedResult(value) {
  return IsKindOf(value, "MappedResult");
}
function IsNever(value) {
  return IsKindOf(value, "Never");
}
function IsNot(value) {
  return IsKindOf(value, "Not");
}
function IsNull3(value) {
  return IsKindOf(value, "Null");
}
function IsNumber3(value) {
  return IsKindOf(value, "Number");
}
function IsObject3(value) {
  return IsKindOf(value, "Object");
}
function IsPromise2(value) {
  return IsKindOf(value, "Promise");
}
function IsRecord(value) {
  return IsKindOf(value, "Record");
}
function IsRef(value) {
  return IsKindOf(value, "Ref");
}
function IsRegExp2(value) {
  return IsKindOf(value, "RegExp");
}
function IsString3(value) {
  return IsKindOf(value, "String");
}
function IsSymbol3(value) {
  return IsKindOf(value, "Symbol");
}
function IsTemplateLiteral(value) {
  return IsKindOf(value, "TemplateLiteral");
}
function IsThis(value) {
  return IsKindOf(value, "This");
}
function IsTransform(value) {
  return IsObject(value) && TransformKind in value;
}
function IsTuple(value) {
  return IsKindOf(value, "Tuple");
}
function IsUndefined3(value) {
  return IsKindOf(value, "Undefined");
}
function IsUnion(value) {
  return IsKindOf(value, "Union");
}
function IsUint8Array3(value) {
  return IsKindOf(value, "Uint8Array");
}
function IsUnknown(value) {
  return IsKindOf(value, "Unknown");
}
function IsUnsafe(value) {
  return IsKindOf(value, "Unsafe");
}
function IsVoid(value) {
  return IsKindOf(value, "Void");
}
function IsKind(value) {
  return IsObject(value) && Kind in value && IsString(value[Kind]);
}
function IsSchema(value) {
  return IsAny(value) || IsArgument(value) || IsArray3(value) || IsBoolean3(value) || IsBigInt3(value) || IsAsyncIterator3(value) || IsComputed(value) || IsConstructor(value) || IsDate3(value) || IsFunction3(value) || IsInteger2(value) || IsIntersect(value) || IsIterator3(value) || IsLiteral(value) || IsMappedKey(value) || IsMappedResult(value) || IsNever(value) || IsNot(value) || IsNull3(value) || IsNumber3(value) || IsObject3(value) || IsPromise2(value) || IsRecord(value) || IsRef(value) || IsRegExp2(value) || IsString3(value) || IsSymbol3(value) || IsTemplateLiteral(value) || IsThis(value) || IsTuple(value) || IsUndefined3(value) || IsUnion(value) || IsUint8Array3(value) || IsUnknown(value) || IsUnsafe(value) || IsVoid(value) || IsKind(value);
}
// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/guard/type.mjs
var KnownTypes = [
  "Argument",
  "Any",
  "Array",
  "AsyncIterator",
  "BigInt",
  "Boolean",
  "Computed",
  "Constructor",
  "Date",
  "Enum",
  "Function",
  "Integer",
  "Intersect",
  "Iterator",
  "Literal",
  "MappedKey",
  "MappedResult",
  "Not",
  "Null",
  "Number",
  "Object",
  "Promise",
  "Record",
  "Ref",
  "RegExp",
  "String",
  "Symbol",
  "TemplateLiteral",
  "This",
  "Tuple",
  "Undefined",
  "Union",
  "Uint8Array",
  "Unknown",
  "Void"
];
function IsPattern(value) {
  try {
    return new RegExp(value), !0;
  } catch {
    return !1;
  }
}
function IsControlCharacterFree(value) {
  if (!IsString(value))
    return !1;
  for (let i = 0;i < value.length; i++) {
    let code = value.charCodeAt(i);
    if (code >= 7 && code <= 13 || code === 27 || code === 127)
      return !1;
  }
  return !0;
}
function IsAdditionalProperties(value) {
  return IsOptionalBoolean(value) || IsSchema2(value);
}
function IsOptionalBigInt(value) {
  return IsUndefined(value) || IsBigInt(value);
}
function IsOptionalNumber(value) {
  return IsUndefined(value) || IsNumber(value);
}
function IsOptionalBoolean(value) {
  return IsUndefined(value) || IsBoolean(value);
}
function IsOptionalString(value) {
  return IsUndefined(value) || IsString(value);
}
function IsOptionalPattern(value) {
  return IsUndefined(value) || IsString(value) && IsControlCharacterFree(value) && IsPattern(value);
}
function IsOptionalFormat(value) {
  return IsUndefined(value) || IsString(value) && IsControlCharacterFree(value);
}
function IsOptionalSchema(value) {
  return IsUndefined(value) || IsSchema2(value);
}
function IsOptional2(value) {
  return IsObject(value) && value[OptionalKind] === "Optional";
}
function IsAny2(value) {
  return IsKindOf2(value, "Any") && IsOptionalString(value.$id);
}
function IsArgument2(value) {
  return IsKindOf2(value, "Argument") && IsNumber(value.index);
}
function IsArray4(value) {
  return IsKindOf2(value, "Array") && value.type === "array" && IsOptionalString(value.$id) && IsSchema2(value.items) && IsOptionalNumber(value.minItems) && IsOptionalNumber(value.maxItems) && IsOptionalBoolean(value.uniqueItems) && IsOptionalSchema(value.contains) && IsOptionalNumber(value.minContains) && IsOptionalNumber(value.maxContains);
}
function IsAsyncIterator4(value) {
  return IsKindOf2(value, "AsyncIterator") && value.type === "AsyncIterator" && IsOptionalString(value.$id) && IsSchema2(value.items);
}
function IsBigInt4(value) {
  return IsKindOf2(value, "BigInt") && value.type === "bigint" && IsOptionalString(value.$id) && IsOptionalBigInt(value.exclusiveMaximum) && IsOptionalBigInt(value.exclusiveMinimum) && IsOptionalBigInt(value.maximum) && IsOptionalBigInt(value.minimum) && IsOptionalBigInt(value.multipleOf);
}
function IsBoolean4(value) {
  return IsKindOf2(value, "Boolean") && value.type === "boolean" && IsOptionalString(value.$id);
}
function IsComputed2(value) {
  return IsKindOf2(value, "Computed") && IsString(value.target) && IsArray(value.parameters) && value.parameters.every((schema) => IsSchema2(schema));
}
function IsConstructor2(value) {
  return IsKindOf2(value, "Constructor") && value.type === "Constructor" && IsOptionalString(value.$id) && IsArray(value.parameters) && value.parameters.every((schema) => IsSchema2(schema)) && IsSchema2(value.returns);
}
function IsDate4(value) {
  return IsKindOf2(value, "Date") && value.type === "Date" && IsOptionalString(value.$id) && IsOptionalNumber(value.exclusiveMaximumTimestamp) && IsOptionalNumber(value.exclusiveMinimumTimestamp) && IsOptionalNumber(value.maximumTimestamp) && IsOptionalNumber(value.minimumTimestamp) && IsOptionalNumber(value.multipleOfTimestamp);
}
function IsFunction4(value) {
  return IsKindOf2(value, "Function") && value.type === "Function" && IsOptionalString(value.$id) && IsArray(value.parameters) && value.parameters.every((schema) => IsSchema2(schema)) && IsSchema2(value.returns);
}
function IsInteger3(value) {
  return IsKindOf2(value, "Integer") && value.type === "integer" && IsOptionalString(value.$id) && IsOptionalNumber(value.exclusiveMaximum) && IsOptionalNumber(value.exclusiveMinimum) && IsOptionalNumber(value.maximum) && IsOptionalNumber(value.minimum) && IsOptionalNumber(value.multipleOf);
}
function IsProperties(value) {
  return IsObject(value) && Object.entries(value).every(([key, schema]) => IsControlCharacterFree(key) && IsSchema2(schema));
}
function IsIntersect2(value) {
  return IsKindOf2(value, "Intersect") && (IsString(value.type) && value.type !== "object" ? !1 : !0) && IsArray(value.allOf) && value.allOf.every((schema) => IsSchema2(schema) && !IsTransform2(schema)) && IsOptionalString(value.type) && (IsOptionalBoolean(value.unevaluatedProperties) || IsOptionalSchema(value.unevaluatedProperties)) && IsOptionalString(value.$id);
}
function IsIterator4(value) {
  return IsKindOf2(value, "Iterator") && value.type === "Iterator" && IsOptionalString(value.$id) && IsSchema2(value.items);
}
function IsKindOf2(value, kind) {
  return IsObject(value) && Kind in value && value[Kind] === kind;
}
function IsLiteralString(value) {
  return IsLiteral2(value) && IsString(value.const);
}
function IsLiteralNumber(value) {
  return IsLiteral2(value) && IsNumber(value.const);
}
function IsLiteralBoolean(value) {
  return IsLiteral2(value) && IsBoolean(value.const);
}
function IsLiteral2(value) {
  return IsKindOf2(value, "Literal") && IsOptionalString(value.$id) && IsLiteralValue2(value.const);
}
function IsLiteralValue2(value) {
  return IsBoolean(value) || IsNumber(value) || IsString(value);
}
function IsMappedKey2(value) {
  return IsKindOf2(value, "MappedKey") && IsArray(value.keys) && value.keys.every((key) => IsNumber(key) || IsString(key));
}
function IsMappedResult2(value) {
  return IsKindOf2(value, "MappedResult") && IsProperties(value.properties);
}
function IsNever2(value) {
  return IsKindOf2(value, "Never") && IsObject(value.not) && Object.getOwnPropertyNames(value.not).length === 0;
}
function IsNot2(value) {
  return IsKindOf2(value, "Not") && IsSchema2(value.not);
}
function IsNull4(value) {
  return IsKindOf2(value, "Null") && value.type === "null" && IsOptionalString(value.$id);
}
function IsNumber4(value) {
  return IsKindOf2(value, "Number") && value.type === "number" && IsOptionalString(value.$id) && IsOptionalNumber(value.exclusiveMaximum) && IsOptionalNumber(value.exclusiveMinimum) && IsOptionalNumber(value.maximum) && IsOptionalNumber(value.minimum) && IsOptionalNumber(value.multipleOf);
}
function IsObject4(value) {
  return IsKindOf2(value, "Object") && value.type === "object" && IsOptionalString(value.$id) && IsProperties(value.properties) && IsAdditionalProperties(value.additionalProperties) && IsOptionalNumber(value.minProperties) && IsOptionalNumber(value.maxProperties);
}
function IsPromise3(value) {
  return IsKindOf2(value, "Promise") && value.type === "Promise" && IsOptionalString(value.$id) && IsSchema2(value.item);
}
function IsRecord2(value) {
  return IsKindOf2(value, "Record") && value.type === "object" && IsOptionalString(value.$id) && IsAdditionalProperties(value.additionalProperties) && IsObject(value.patternProperties) && ((schema) => {
    let keys = Object.getOwnPropertyNames(schema.patternProperties);
    return keys.length === 1 && IsPattern(keys[0]) && IsObject(schema.patternProperties) && IsSchema2(schema.patternProperties[keys[0]]);
  })(value);
}
function IsRef2(value) {
  return IsKindOf2(value, "Ref") && IsOptionalString(value.$id) && IsString(value.$ref);
}
function IsRegExp3(value) {
  return IsKindOf2(value, "RegExp") && IsOptionalString(value.$id) && IsString(value.source) && IsString(value.flags) && IsOptionalNumber(value.maxLength) && IsOptionalNumber(value.minLength);
}
function IsString4(value) {
  return IsKindOf2(value, "String") && value.type === "string" && IsOptionalString(value.$id) && IsOptionalNumber(value.minLength) && IsOptionalNumber(value.maxLength) && IsOptionalPattern(value.pattern) && IsOptionalFormat(value.format);
}
function IsSymbol4(value) {
  return IsKindOf2(value, "Symbol") && value.type === "symbol" && IsOptionalString(value.$id);
}
function IsTemplateLiteral2(value) {
  return IsKindOf2(value, "TemplateLiteral") && value.type === "string" && IsString(value.pattern) && value.pattern[0] === "^" && value.pattern[value.pattern.length - 1] === "$";
}
function IsThis2(value) {
  return IsKindOf2(value, "This") && IsOptionalString(value.$id) && IsString(value.$ref);
}
function IsTransform2(value) {
  return IsObject(value) && TransformKind in value;
}
function IsTuple2(value) {
  return IsKindOf2(value, "Tuple") && value.type === "array" && IsOptionalString(value.$id) && IsNumber(value.minItems) && IsNumber(value.maxItems) && value.minItems === value.maxItems && (IsUndefined(value.items) && IsUndefined(value.additionalItems) && value.minItems === 0 || IsArray(value.items) && value.items.every((schema) => IsSchema2(schema)));
}
function IsUndefined4(value) {
  return IsKindOf2(value, "Undefined") && value.type === "undefined" && IsOptionalString(value.$id);
}
function IsUnion2(value) {
  return IsKindOf2(value, "Union") && IsOptionalString(value.$id) && IsObject(value) && IsArray(value.anyOf) && value.anyOf.every((schema) => IsSchema2(schema));
}
function IsUint8Array4(value) {
  return IsKindOf2(value, "Uint8Array") && value.type === "Uint8Array" && IsOptionalString(value.$id) && IsOptionalNumber(value.minByteLength) && IsOptionalNumber(value.maxByteLength);
}
function IsUnknown2(value) {
  return IsKindOf2(value, "Unknown") && IsOptionalString(value.$id);
}
function IsUnsafe2(value) {
  return IsKindOf2(value, "Unsafe");
}
function IsVoid2(value) {
  return IsKindOf2(value, "Void") && value.type === "void" && IsOptionalString(value.$id);
}
function IsKind2(value) {
  return IsObject(value) && Kind in value && IsString(value[Kind]) && !KnownTypes.includes(value[Kind]);
}
function IsSchema2(value) {
  return IsObject(value) && (IsAny2(value) || IsArgument2(value) || IsArray4(value) || IsBoolean4(value) || IsBigInt4(value) || IsAsyncIterator4(value) || IsComputed2(value) || IsConstructor2(value) || IsDate4(value) || IsFunction4(value) || IsInteger3(value) || IsIntersect2(value) || IsIterator4(value) || IsLiteral2(value) || IsMappedKey2(value) || IsMappedResult2(value) || IsNever2(value) || IsNot2(value) || IsNull4(value) || IsNumber4(value) || IsObject4(value) || IsPromise3(value) || IsRecord2(value) || IsRef2(value) || IsRegExp3(value) || IsString4(value) || IsSymbol4(value) || IsTemplateLiteral2(value) || IsThis2(value) || IsTuple2(value) || IsUndefined4(value) || IsUnion2(value) || IsUint8Array4(value) || IsUnknown2(value) || IsUnsafe2(value) || IsVoid2(value) || IsKind2(value));
}
// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/patterns/patterns.mjs
var PatternBoolean = "(true|false)", PatternNumber = "(0|[1-9][0-9]*)", PatternString = "(.*)";
var PatternNumberExact = "^(0|[1-9][0-9]*)$", PatternStringExact = "^(.*)$", PatternNeverExact = "^(?!.*)$";

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/registry/format.mjs
var map = /* @__PURE__ */ new Map;
function Has(format) {
  return map.has(format);
}
function Set2(format, func) {
  map.set(format, func);
}
function Get(format) {
  return map.get(format);
}
// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/registry/type.mjs
var map2 = /* @__PURE__ */ new Map;
function Has2(kind) {
  return map2.has(kind);
}
function Set3(kind, func) {
  map2.set(kind, func);
}
function Get2(kind) {
  return map2.get(kind);
}
// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/sets/set.mjs
function SetIncludes(T, S) {
  return T.includes(S);
}
function SetDistinct(T) {
  return [...new Set(T)];
}
function SetIntersect(T, S) {
  return T.filter((L) => S.includes(L));
}
function SetIntersectManyResolve(T, Init) {
  return T.reduce((Acc, L) => SetIntersect(Acc, L), Init);
}
function SetIntersectMany(T) {
  return T.length === 1 ? T[0] : T.length > 1 ? SetIntersectManyResolve(T.slice(1), T[0]) : [];
}
function SetUnionMany(T) {
  let Acc = [];
  for (let L of T)
    Acc.push(...L);
  return Acc;
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/any/any.mjs
function Any(options) {
  return CreateType({ [Kind]: "Any" }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/array/array.mjs
function Array2(items, options) {
  return CreateType({ [Kind]: "Array", type: "array", items }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/argument/argument.mjs
function Argument(index) {
  return CreateType({ [Kind]: "Argument", index });
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/async-iterator/async-iterator.mjs
function AsyncIterator(items, options) {
  return CreateType({ [Kind]: "AsyncIterator", type: "AsyncIterator", items }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/computed/computed.mjs
function Computed(target, parameters, options) {
  return CreateType({ [Kind]: "Computed", target, parameters }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/discard/discard.mjs
function DiscardKey(value, key) {
  let { [key]: _, ...rest } = value;
  return rest;
}
function Discard(value, keys) {
  return keys.reduce((acc, key) => DiscardKey(acc, key), value);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/never/never.mjs
function Never(options) {
  return CreateType({ [Kind]: "Never", not: {} }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/mapped/mapped-result.mjs
function MappedResult(properties) {
  return CreateType({
    [Kind]: "MappedResult",
    properties
  });
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/constructor/constructor.mjs
function Constructor(parameters, returns, options) {
  return CreateType({ [Kind]: "Constructor", type: "Constructor", parameters, returns }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/function/function.mjs
function Function2(parameters, returns, options) {
  return CreateType({ [Kind]: "Function", type: "Function", parameters, returns }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/union/union-create.mjs
function UnionCreate(T, options) {
  return CreateType({ [Kind]: "Union", anyOf: T }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/union/union-evaluated.mjs
function IsUnionOptional(types) {
  return types.some((type) => IsOptional(type));
}
function RemoveOptionalFromRest(types) {
  return types.map((left) => IsOptional(left) ? RemoveOptionalFromType(left) : left);
}
function RemoveOptionalFromType(T) {
  return Discard(T, [OptionalKind]);
}
function ResolveUnion(types, options) {
  return IsUnionOptional(types) ? Optional(UnionCreate(RemoveOptionalFromRest(types), options)) : UnionCreate(RemoveOptionalFromRest(types), options);
}
function UnionEvaluated(T, options) {
  return T.length === 1 ? CreateType(T[0], options) : T.length === 0 ? Never(options) : ResolveUnion(T, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/union/union.mjs
function Union(types, options) {
  return types.length === 0 ? Never(options) : types.length === 1 ? CreateType(types[0], options) : UnionCreate(types, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/template-literal/parse.mjs
class TemplateLiteralParserError extends TypeBoxError {
}
function Unescape(pattern) {
  return pattern.replace(/\\\$/g, "$").replace(/\\\*/g, "*").replace(/\\\^/g, "^").replace(/\\\|/g, "|").replace(/\\\(/g, "(").replace(/\\\)/g, ")");
}
function IsNonEscaped(pattern, index, char) {
  return pattern[index] === char && pattern.charCodeAt(index - 1) !== 92;
}
function IsOpenParen(pattern, index) {
  return IsNonEscaped(pattern, index, "(");
}
function IsCloseParen(pattern, index) {
  return IsNonEscaped(pattern, index, ")");
}
function IsSeparator(pattern, index) {
  return IsNonEscaped(pattern, index, "|");
}
function IsGroup(pattern) {
  if (!(IsOpenParen(pattern, 0) && IsCloseParen(pattern, pattern.length - 1)))
    return !1;
  let count = 0;
  for (let index = 0;index < pattern.length; index++) {
    if (IsOpenParen(pattern, index))
      count += 1;
    if (IsCloseParen(pattern, index))
      count -= 1;
    if (count === 0 && index !== pattern.length - 1)
      return !1;
  }
  return !0;
}
function InGroup(pattern) {
  return pattern.slice(1, pattern.length - 1);
}
function IsPrecedenceOr(pattern) {
  let count = 0;
  for (let index = 0;index < pattern.length; index++) {
    if (IsOpenParen(pattern, index))
      count += 1;
    if (IsCloseParen(pattern, index))
      count -= 1;
    if (IsSeparator(pattern, index) && count === 0)
      return !0;
  }
  return !1;
}
function IsPrecedenceAnd(pattern) {
  for (let index = 0;index < pattern.length; index++)
    if (IsOpenParen(pattern, index))
      return !0;
  return !1;
}
function Or(pattern) {
  let [count, start] = [0, 0], expressions = [];
  for (let index = 0;index < pattern.length; index++) {
    if (IsOpenParen(pattern, index))
      count += 1;
    if (IsCloseParen(pattern, index))
      count -= 1;
    if (IsSeparator(pattern, index) && count === 0) {
      let range = pattern.slice(start, index);
      if (range.length > 0)
        expressions.push(TemplateLiteralParse(range));
      start = index + 1;
    }
  }
  let range = pattern.slice(start);
  if (range.length > 0)
    expressions.push(TemplateLiteralParse(range));
  if (expressions.length === 0)
    return { type: "const", const: "" };
  if (expressions.length === 1)
    return expressions[0];
  return { type: "or", expr: expressions };
}
function And(pattern) {
  function Group(value, index) {
    if (!IsOpenParen(value, index))
      throw new TemplateLiteralParserError("TemplateLiteralParser: Index must point to open parens");
    let count = 0;
    for (let scan = index;scan < value.length; scan++) {
      if (IsOpenParen(value, scan))
        count += 1;
      if (IsCloseParen(value, scan))
        count -= 1;
      if (count === 0)
        return [index, scan];
    }
    throw new TemplateLiteralParserError("TemplateLiteralParser: Unclosed group parens in expression");
  }
  function Range(pattern, index) {
    for (let scan = index;scan < pattern.length; scan++)
      if (IsOpenParen(pattern, scan))
        return [index, scan];
    return [index, pattern.length];
  }
  let expressions = [];
  for (let index = 0;index < pattern.length; index++)
    if (IsOpenParen(pattern, index)) {
      let [start, end] = Group(pattern, index), range = pattern.slice(start, end + 1);
      expressions.push(TemplateLiteralParse(range)), index = end;
    } else {
      let [start, end] = Range(pattern, index), range = pattern.slice(start, end);
      if (range.length > 0)
        expressions.push(TemplateLiteralParse(range));
      index = end - 1;
    }
  return expressions.length === 0 ? { type: "const", const: "" } : expressions.length === 1 ? expressions[0] : { type: "and", expr: expressions };
}
function TemplateLiteralParse(pattern) {
  return IsGroup(pattern) ? TemplateLiteralParse(InGroup(pattern)) : IsPrecedenceOr(pattern) ? Or(pattern) : IsPrecedenceAnd(pattern) ? And(pattern) : { type: "const", const: Unescape(pattern) };
}
function TemplateLiteralParseExact(pattern) {
  return TemplateLiteralParse(pattern.slice(1, pattern.length - 1));
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/template-literal/finite.mjs
class TemplateLiteralFiniteError extends TypeBoxError {
}
function IsNumberExpression(expression) {
  return expression.type === "or" && expression.expr.length === 2 && expression.expr[0].type === "const" && expression.expr[0].const === "0" && expression.expr[1].type === "const" && expression.expr[1].const === "[1-9][0-9]*";
}
function IsBooleanExpression(expression) {
  return expression.type === "or" && expression.expr.length === 2 && expression.expr[0].type === "const" && expression.expr[0].const === "true" && expression.expr[1].type === "const" && expression.expr[1].const === "false";
}
function IsStringExpression(expression) {
  return expression.type === "const" && expression.const === ".*";
}
function IsTemplateLiteralExpressionFinite(expression) {
  return IsNumberExpression(expression) || IsStringExpression(expression) ? !1 : IsBooleanExpression(expression) ? !0 : expression.type === "and" ? expression.expr.every((expr) => IsTemplateLiteralExpressionFinite(expr)) : expression.type === "or" ? expression.expr.every((expr) => IsTemplateLiteralExpressionFinite(expr)) : expression.type === "const" ? !0 : (() => {
    throw new TemplateLiteralFiniteError("Unknown expression type");
  })();
}
function IsTemplateLiteralFinite(schema) {
  let expression = TemplateLiteralParseExact(schema.pattern);
  return IsTemplateLiteralExpressionFinite(expression);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/template-literal/generate.mjs
class TemplateLiteralGenerateError extends TypeBoxError {
}
function* GenerateReduce(buffer) {
  if (buffer.length === 1)
    return yield* buffer[0];
  for (let left of buffer[0])
    for (let right of GenerateReduce(buffer.slice(1)))
      yield `${left}${right}`;
}
function* GenerateAnd(expression) {
  return yield* GenerateReduce(expression.expr.map((expr) => [...TemplateLiteralExpressionGenerate(expr)]));
}
function* GenerateOr(expression) {
  for (let expr of expression.expr)
    yield* TemplateLiteralExpressionGenerate(expr);
}
function* GenerateConst(expression) {
  return yield expression.const;
}
function* TemplateLiteralExpressionGenerate(expression) {
  return expression.type === "and" ? yield* GenerateAnd(expression) : expression.type === "or" ? yield* GenerateOr(expression) : expression.type === "const" ? yield* GenerateConst(expression) : (() => {
    throw new TemplateLiteralGenerateError("Unknown expression");
  })();
}
function TemplateLiteralGenerate(schema) {
  let expression = TemplateLiteralParseExact(schema.pattern);
  return IsTemplateLiteralExpressionFinite(expression) ? [...TemplateLiteralExpressionGenerate(expression)] : [];
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/literal/literal.mjs
function Literal(value, options) {
  return CreateType({
    [Kind]: "Literal",
    const: value,
    type: typeof value
  }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/boolean/boolean.mjs
function Boolean2(options) {
  return CreateType({ [Kind]: "Boolean", type: "boolean" }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/bigint/bigint.mjs
function BigInt2(options) {
  return CreateType({ [Kind]: "BigInt", type: "bigint" }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/number/number.mjs
function Number2(options) {
  return CreateType({ [Kind]: "Number", type: "number" }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/string/string.mjs
function String2(options) {
  return CreateType({ [Kind]: "String", type: "string" }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/template-literal/syntax.mjs
function* FromUnion(syntax) {
  let trim = syntax.trim().replace(/"|'/g, "");
  return trim === "boolean" ? yield Boolean2() : trim === "number" ? yield Number2() : trim === "bigint" ? yield BigInt2() : trim === "string" ? yield String2() : yield (() => {
    let literals = trim.split("|").map((literal) => Literal(literal.trim()));
    return literals.length === 0 ? Never() : literals.length === 1 ? literals[0] : UnionEvaluated(literals);
  })();
}
function* FromTerminal(syntax) {
  if (syntax[1] !== "{") {
    let L = Literal("$"), R = FromSyntax(syntax.slice(1));
    return yield* [L, ...R];
  }
  for (let i = 2;i < syntax.length; i++)
    if (syntax[i] === "}") {
      let L = FromUnion(syntax.slice(2, i)), R = FromSyntax(syntax.slice(i + 1));
      return yield* [...L, ...R];
    }
  yield Literal(syntax);
}
function* FromSyntax(syntax) {
  for (let i = 0;i < syntax.length; i++)
    if (syntax[i] === "$") {
      let L = Literal(syntax.slice(0, i)), R = FromTerminal(syntax.slice(i));
      return yield* [L, ...R];
    }
  yield Literal(syntax);
}
function TemplateLiteralSyntax(syntax) {
  return [...FromSyntax(syntax)];
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/template-literal/pattern.mjs
class TemplateLiteralPatternError extends TypeBoxError {
}
function Escape(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function Visit2(schema, acc) {
  return IsTemplateLiteral(schema) ? schema.pattern.slice(1, schema.pattern.length - 1) : IsUnion(schema) ? `(${schema.anyOf.map((schema) => Visit2(schema, acc)).join("|")})` : IsNumber3(schema) ? `${acc}${PatternNumber}` : IsInteger2(schema) ? `${acc}${PatternNumber}` : IsBigInt3(schema) ? `${acc}${PatternNumber}` : IsString3(schema) ? `${acc}${PatternString}` : IsLiteral(schema) ? `${acc}${Escape(schema.const.toString())}` : IsBoolean3(schema) ? `${acc}${PatternBoolean}` : (() => {
    throw new TemplateLiteralPatternError(`Unexpected Kind '${schema[Kind]}'`);
  })();
}
function TemplateLiteralPattern(kinds) {
  return `^${kinds.map((schema) => Visit2(schema, "")).join("")}$`;
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/template-literal/union.mjs
function TemplateLiteralToUnion(schema) {
  let L = TemplateLiteralGenerate(schema).map((S) => Literal(S));
  return UnionEvaluated(L);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/template-literal/template-literal.mjs
function TemplateLiteral(unresolved, options) {
  let pattern = IsString(unresolved) ? TemplateLiteralPattern(TemplateLiteralSyntax(unresolved)) : TemplateLiteralPattern(unresolved);
  return CreateType({ [Kind]: "TemplateLiteral", type: "string", pattern }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/indexed/indexed-property-keys.mjs
function FromTemplateLiteral(templateLiteral) {
  return TemplateLiteralGenerate(templateLiteral).map((key) => key.toString());
}
function FromUnion2(types) {
  let result = [];
  for (let type of types)
    result.push(...IndexPropertyKeys(type));
  return result;
}
function FromLiteral(literalValue) {
  return [literalValue.toString()];
}
function IndexPropertyKeys(type) {
  return [...new Set(IsTemplateLiteral(type) ? FromTemplateLiteral(type) : IsUnion(type) ? FromUnion2(type.anyOf) : IsLiteral(type) ? FromLiteral(type.const) : IsNumber3(type) ? ["[number]"] : IsInteger2(type) ? ["[number]"] : [])];
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/indexed/indexed-from-mapped-result.mjs
function FromProperties(type, properties, options) {
  let result = {};
  for (let K2 of Object.getOwnPropertyNames(properties))
    result[K2] = Index(type, IndexPropertyKeys(properties[K2]), options);
  return result;
}
function FromMappedResult(type, mappedResult, options) {
  return FromProperties(type, mappedResult.properties, options);
}
function IndexFromMappedResult(type, mappedResult, options) {
  let properties = FromMappedResult(type, mappedResult, options);
  return MappedResult(properties);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/indexed/indexed.mjs
function FromRest(types, key) {
  return types.map((type) => IndexFromPropertyKey(type, key));
}
function FromIntersectRest(types) {
  return types.filter((type) => !IsNever(type));
}
function FromIntersect(types, key) {
  return IntersectEvaluated(FromIntersectRest(FromRest(types, key)));
}
function FromUnionRest(types) {
  return types.some((L) => IsNever(L)) ? [] : types;
}
function FromUnion3(types, key) {
  return UnionEvaluated(FromUnionRest(FromRest(types, key)));
}
function FromTuple(types, key) {
  return key in types ? types[key] : key === "[number]" ? UnionEvaluated(types) : Never();
}
function FromArray(type, key) {
  return key === "[number]" ? type : Never();
}
function FromProperty(properties, propertyKey) {
  return propertyKey in properties ? properties[propertyKey] : Never();
}
function IndexFromPropertyKey(type, propertyKey) {
  return IsIntersect(type) ? FromIntersect(type.allOf, propertyKey) : IsUnion(type) ? FromUnion3(type.anyOf, propertyKey) : IsTuple(type) ? FromTuple(type.items ?? [], propertyKey) : IsArray3(type) ? FromArray(type.items, propertyKey) : IsObject3(type) ? FromProperty(type.properties, propertyKey) : Never();
}
function IndexFromPropertyKeys(type, propertyKeys) {
  return propertyKeys.map((propertyKey) => IndexFromPropertyKey(type, propertyKey));
}
function FromSchema(type, propertyKeys) {
  return UnionEvaluated(IndexFromPropertyKeys(type, propertyKeys));
}
function Index(type, key, options) {
  if (IsRef(type) || IsRef(key)) {
    if (!IsSchema(type) || !IsSchema(key))
      throw new TypeBoxError("Index types using Ref parameters require both Type and Key to be of TSchema");
    return Computed("Index", [type, key]);
  }
  if (IsMappedResult(key))
    return IndexFromMappedResult(type, key, options);
  if (IsMappedKey(key))
    return IndexFromMappedKey(type, key, options);
  return CreateType(IsSchema(key) ? FromSchema(type, IndexPropertyKeys(key)) : FromSchema(type, key), options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/indexed/indexed-from-mapped-key.mjs
function MappedIndexPropertyKey(type, key, options) {
  return { [key]: Index(type, [key], Clone(options)) };
}
function MappedIndexPropertyKeys(type, propertyKeys, options) {
  return propertyKeys.reduce((result, left) => ({ ...result, ...MappedIndexPropertyKey(type, left, options) }), {});
}
function MappedIndexProperties(type, mappedKey, options) {
  return MappedIndexPropertyKeys(type, mappedKey.keys, options);
}
function IndexFromMappedKey(type, mappedKey, options) {
  let properties = MappedIndexProperties(type, mappedKey, options);
  return MappedResult(properties);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/iterator/iterator.mjs
function Iterator(items, options) {
  return CreateType({ [Kind]: "Iterator", type: "Iterator", items }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/object/object.mjs
function RequiredKeys(properties) {
  let keys = [];
  for (let key in properties)
    if (!IsOptional(properties[key]))
      keys.push(key);
  return keys;
}
function _Object(properties, options) {
  let required = RequiredKeys(properties), schematic = required.length > 0 ? { [Kind]: "Object", type: "object", properties, required } : { [Kind]: "Object", type: "object", properties };
  return CreateType(schematic, options);
}
var Object2 = _Object;

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/promise/promise.mjs
function Promise2(item, options) {
  return CreateType({ [Kind]: "Promise", type: "Promise", item }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/readonly/readonly.mjs
function RemoveReadonly(schema) {
  return CreateType(Discard(schema, [ReadonlyKind]));
}
function AddReadonly(schema) {
  return CreateType({ ...schema, [ReadonlyKind]: "Readonly" });
}
function ReadonlyWithFlag(schema, F) {
  return F === !1 ? RemoveReadonly(schema) : AddReadonly(schema);
}
function Readonly(schema, enable) {
  let F = enable ?? !0;
  return IsMappedResult(schema) ? ReadonlyFromMappedResult(schema, F) : ReadonlyWithFlag(schema, F);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/readonly/readonly-from-mapped-result.mjs
function FromProperties2(K, F) {
  let Acc = {};
  for (let K2 of globalThis.Object.getOwnPropertyNames(K))
    Acc[K2] = Readonly(K[K2], F);
  return Acc;
}
function FromMappedResult2(R, F) {
  return FromProperties2(R.properties, F);
}
function ReadonlyFromMappedResult(R, F) {
  let P = FromMappedResult2(R, F);
  return MappedResult(P);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/tuple/tuple.mjs
function Tuple(types, options) {
  return CreateType(types.length > 0 ? { [Kind]: "Tuple", type: "array", items: types, additionalItems: !1, minItems: types.length, maxItems: types.length } : { [Kind]: "Tuple", type: "array", minItems: types.length, maxItems: types.length }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/mapped/mapped.mjs
function FromMappedResult3(K, P) {
  return K in P ? FromSchemaType(K, P[K]) : MappedResult(P);
}
function MappedKeyToKnownMappedResultProperties(K) {
  return { [K]: Literal(K) };
}
function MappedKeyToUnknownMappedResultProperties(P) {
  let Acc = {};
  for (let L of P)
    Acc[L] = Literal(L);
  return Acc;
}
function MappedKeyToMappedResultProperties(K, P) {
  return SetIncludes(P, K) ? MappedKeyToKnownMappedResultProperties(K) : MappedKeyToUnknownMappedResultProperties(P);
}
function FromMappedKey(K, P) {
  let R = MappedKeyToMappedResultProperties(K, P);
  return FromMappedResult3(K, R);
}
function FromRest2(K, T) {
  return T.map((L) => FromSchemaType(K, L));
}
function FromProperties3(K, T) {
  let Acc = {};
  for (let K2 of globalThis.Object.getOwnPropertyNames(T))
    Acc[K2] = FromSchemaType(K, T[K2]);
  return Acc;
}
function FromSchemaType(K, T) {
  let options = { ...T };
  return IsOptional(T) ? Optional(FromSchemaType(K, Discard(T, [OptionalKind]))) : IsReadonly(T) ? Readonly(FromSchemaType(K, Discard(T, [ReadonlyKind]))) : IsMappedResult(T) ? FromMappedResult3(K, T.properties) : IsMappedKey(T) ? FromMappedKey(K, T.keys) : IsConstructor(T) ? Constructor(FromRest2(K, T.parameters), FromSchemaType(K, T.returns), options) : IsFunction3(T) ? Function2(FromRest2(K, T.parameters), FromSchemaType(K, T.returns), options) : IsAsyncIterator3(T) ? AsyncIterator(FromSchemaType(K, T.items), options) : IsIterator3(T) ? Iterator(FromSchemaType(K, T.items), options) : IsIntersect(T) ? Intersect(FromRest2(K, T.allOf), options) : IsUnion(T) ? Union(FromRest2(K, T.anyOf), options) : IsTuple(T) ? Tuple(FromRest2(K, T.items ?? []), options) : IsObject3(T) ? Object2(FromProperties3(K, T.properties), options) : IsArray3(T) ? Array2(FromSchemaType(K, T.items), options) : IsPromise2(T) ? Promise2(FromSchemaType(K, T.item), options) : T;
}
function MappedFunctionReturnType(K, T) {
  let Acc = {};
  for (let L of K)
    Acc[L] = FromSchemaType(L, T);
  return Acc;
}
function Mapped(key, map, options) {
  let K = IsSchema(key) ? IndexPropertyKeys(key) : key, RT = map({ [Kind]: "MappedKey", keys: K }), R = MappedFunctionReturnType(K, RT);
  return Object2(R, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/optional/optional.mjs
function RemoveOptional(schema) {
  return CreateType(Discard(schema, [OptionalKind]));
}
function AddOptional(schema) {
  return CreateType({ ...schema, [OptionalKind]: "Optional" });
}
function OptionalWithFlag(schema, F) {
  return F === !1 ? RemoveOptional(schema) : AddOptional(schema);
}
function Optional(schema, enable) {
  let F = enable ?? !0;
  return IsMappedResult(schema) ? OptionalFromMappedResult(schema, F) : OptionalWithFlag(schema, F);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/optional/optional-from-mapped-result.mjs
function FromProperties4(P, F) {
  let Acc = {};
  for (let K2 of globalThis.Object.getOwnPropertyNames(P))
    Acc[K2] = Optional(P[K2], F);
  return Acc;
}
function FromMappedResult4(R, F) {
  return FromProperties4(R.properties, F);
}
function OptionalFromMappedResult(R, F) {
  let P = FromMappedResult4(R, F);
  return MappedResult(P);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/intersect/intersect-create.mjs
function IntersectCreate(T, options = {}) {
  let allObjects = T.every((schema) => IsObject3(schema)), clonedUnevaluatedProperties = IsSchema(options.unevaluatedProperties) ? { unevaluatedProperties: options.unevaluatedProperties } : {};
  return CreateType(options.unevaluatedProperties === !1 || IsSchema(options.unevaluatedProperties) || allObjects ? { ...clonedUnevaluatedProperties, [Kind]: "Intersect", type: "object", allOf: T } : { ...clonedUnevaluatedProperties, [Kind]: "Intersect", allOf: T }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/intersect/intersect-evaluated.mjs
function IsIntersectOptional(types) {
  return types.every((left) => IsOptional(left));
}
function RemoveOptionalFromType2(type) {
  return Discard(type, [OptionalKind]);
}
function RemoveOptionalFromRest2(types) {
  return types.map((left) => IsOptional(left) ? RemoveOptionalFromType2(left) : left);
}
function ResolveIntersect(types, options) {
  return IsIntersectOptional(types) ? Optional(IntersectCreate(RemoveOptionalFromRest2(types), options)) : IntersectCreate(RemoveOptionalFromRest2(types), options);
}
function IntersectEvaluated(types, options = {}) {
  if (types.length === 1)
    return CreateType(types[0], options);
  if (types.length === 0)
    return Never(options);
  if (types.some((schema) => IsTransform(schema)))
    throw Error("Cannot intersect transform types");
  return ResolveIntersect(types, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/intersect/intersect.mjs
function Intersect(types, options) {
  if (types.length === 1)
    return CreateType(types[0], options);
  if (types.length === 0)
    return Never(options);
  if (types.some((schema) => IsTransform(schema)))
    throw Error("Cannot intersect transform types");
  return IntersectCreate(types, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/ref/ref.mjs
function Ref(...args) {
  let [$ref, options] = typeof args[0] === "string" ? [args[0], args[1]] : [args[0].$id, args[1]];
  if (typeof $ref !== "string")
    throw new TypeBoxError("Ref: $ref must be a string");
  return CreateType({ [Kind]: "Ref", $ref }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/awaited/awaited.mjs
function FromComputed(target, parameters) {
  return Computed("Awaited", [Computed(target, parameters)]);
}
function FromRef($ref) {
  return Computed("Awaited", [Ref($ref)]);
}
function FromIntersect2(types) {
  return Intersect(FromRest3(types));
}
function FromUnion4(types) {
  return Union(FromRest3(types));
}
function FromPromise(type) {
  return Awaited(type);
}
function FromRest3(types) {
  return types.map((type) => Awaited(type));
}
function Awaited(type, options) {
  return CreateType(IsComputed(type) ? FromComputed(type.target, type.parameters) : IsIntersect(type) ? FromIntersect2(type.allOf) : IsUnion(type) ? FromUnion4(type.anyOf) : IsPromise2(type) ? FromPromise(type.item) : IsRef(type) ? FromRef(type.$ref) : type, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/keyof/keyof-property-keys.mjs
function FromRest4(types) {
  let result = [];
  for (let L of types)
    result.push(KeyOfPropertyKeys(L));
  return result;
}
function FromIntersect3(types) {
  let propertyKeysArray = FromRest4(types);
  return SetUnionMany(propertyKeysArray);
}
function FromUnion5(types) {
  let propertyKeysArray = FromRest4(types);
  return SetIntersectMany(propertyKeysArray);
}
function FromTuple2(types) {
  return types.map((_, indexer) => indexer.toString());
}
function FromArray2(_) {
  return ["[number]"];
}
function FromProperties5(T) {
  return globalThis.Object.getOwnPropertyNames(T);
}
function FromPatternProperties(patternProperties) {
  if (!includePatternProperties)
    return [];
  return globalThis.Object.getOwnPropertyNames(patternProperties).map((key) => key[0] === "^" && key[key.length - 1] === "$" ? key.slice(1, key.length - 1) : key);
}
function KeyOfPropertyKeys(type) {
  return IsIntersect(type) ? FromIntersect3(type.allOf) : IsUnion(type) ? FromUnion5(type.anyOf) : IsTuple(type) ? FromTuple2(type.items ?? []) : IsArray3(type) ? FromArray2(type.items) : IsObject3(type) ? FromProperties5(type.properties) : IsRecord(type) ? FromPatternProperties(type.patternProperties) : [];
}
var includePatternProperties = !1;
function KeyOfPattern(schema) {
  includePatternProperties = !0;
  let keys = KeyOfPropertyKeys(schema);
  return includePatternProperties = !1, `^(${keys.map((key) => `(${key})`).join("|")})$`;
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/keyof/keyof.mjs
function FromComputed2(target, parameters) {
  return Computed("KeyOf", [Computed(target, parameters)]);
}
function FromRef2($ref) {
  return Computed("KeyOf", [Ref($ref)]);
}
function KeyOfFromType(type, options) {
  let propertyKeys = KeyOfPropertyKeys(type), propertyKeyTypes = KeyOfPropertyKeysToRest(propertyKeys), result = UnionEvaluated(propertyKeyTypes);
  return CreateType(result, options);
}
function KeyOfPropertyKeysToRest(propertyKeys) {
  return propertyKeys.map((L) => L === "[number]" ? Number2() : Literal(L));
}
function KeyOf(type, options) {
  return IsComputed(type) ? FromComputed2(type.target, type.parameters) : IsRef(type) ? FromRef2(type.$ref) : IsMappedResult(type) ? KeyOfFromMappedResult(type, options) : KeyOfFromType(type, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/keyof/keyof-from-mapped-result.mjs
function FromProperties6(properties, options) {
  let result = {};
  for (let K2 of globalThis.Object.getOwnPropertyNames(properties))
    result[K2] = KeyOf(properties[K2], Clone(options));
  return result;
}
function FromMappedResult5(mappedResult, options) {
  return FromProperties6(mappedResult.properties, options);
}
function KeyOfFromMappedResult(mappedResult, options) {
  let properties = FromMappedResult5(mappedResult, options);
  return MappedResult(properties);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/keyof/keyof-property-entries.mjs
function KeyOfPropertyEntries(schema) {
  let keys = KeyOfPropertyKeys(schema), schemas = IndexFromPropertyKeys(schema, keys);
  return keys.map((_, index) => [keys[index], schemas[index]]);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/composite/composite.mjs
function CompositeKeys(T) {
  let Acc = [];
  for (let L of T)
    Acc.push(...KeyOfPropertyKeys(L));
  return SetDistinct(Acc);
}
function FilterNever(T) {
  return T.filter((L) => !IsNever(L));
}
function CompositeProperty(T, K) {
  let Acc = [];
  for (let L of T)
    Acc.push(...IndexFromPropertyKeys(L, [K]));
  return FilterNever(Acc);
}
function CompositeProperties(T, K) {
  let Acc = {};
  for (let L of K)
    Acc[L] = IntersectEvaluated(CompositeProperty(T, L));
  return Acc;
}
function Composite(T, options) {
  let K = CompositeKeys(T), P = CompositeProperties(T, K);
  return Object2(P, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/date/date.mjs
function Date2(options) {
  return CreateType({ [Kind]: "Date", type: "Date" }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/null/null.mjs
function Null(options) {
  return CreateType({ [Kind]: "Null", type: "null" }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/symbol/symbol.mjs
function Symbol2(options) {
  return CreateType({ [Kind]: "Symbol", type: "symbol" }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/undefined/undefined.mjs
function Undefined(options) {
  return CreateType({ [Kind]: "Undefined", type: "undefined" }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/uint8array/uint8array.mjs
function Uint8Array2(options) {
  return CreateType({ [Kind]: "Uint8Array", type: "Uint8Array" }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/unknown/unknown.mjs
function Unknown(options) {
  return CreateType({ [Kind]: "Unknown" }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/const/const.mjs
function FromArray3(T) {
  return T.map((L) => FromValue(L, !1));
}
function FromProperties7(value) {
  let Acc = {};
  for (let K of globalThis.Object.getOwnPropertyNames(value))
    Acc[K] = Readonly(FromValue(value[K], !1));
  return Acc;
}
function ConditionalReadonly(T, root) {
  return root === !0 ? T : Readonly(T);
}
function FromValue(value, root) {
  return IsAsyncIterator(value) ? ConditionalReadonly(Any(), root) : IsIterator(value) ? ConditionalReadonly(Any(), root) : IsArray(value) ? Readonly(Tuple(FromArray3(value))) : IsUint8Array(value) ? Uint8Array2() : IsDate(value) ? Date2() : IsObject(value) ? ConditionalReadonly(Object2(FromProperties7(value)), root) : IsFunction(value) ? ConditionalReadonly(Function2([], Unknown()), root) : IsUndefined(value) ? Undefined() : IsNull(value) ? Null() : IsSymbol(value) ? Symbol2() : IsBigInt(value) ? BigInt2() : IsNumber(value) ? Literal(value) : IsBoolean(value) ? Literal(value) : IsString(value) ? Literal(value) : Object2({});
}
function Const(T, options) {
  return CreateType(FromValue(T, !0), options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/constructor-parameters/constructor-parameters.mjs
function ConstructorParameters(schema, options) {
  return IsConstructor(schema) ? Tuple(schema.parameters, options) : Never(options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/enum/enum.mjs
function Enum(item, options) {
  if (IsUndefined(item))
    throw Error("Enum undefined or empty");
  let values1 = globalThis.Object.getOwnPropertyNames(item).filter((key) => isNaN(key)).map((key) => item[key]), anyOf = [...new Set(values1)].map((value) => Literal(value));
  return Union(anyOf, { ...options, [Hint]: "Enum" });
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/extends/extends-check.mjs
class ExtendsResolverError extends TypeBoxError {
}
var ExtendsResult;
(function(ExtendsResult) {
  ExtendsResult[ExtendsResult.Union = 0] = "Union", ExtendsResult[ExtendsResult.True = 1] = "True", ExtendsResult[ExtendsResult.False = 2] = "False";
})(ExtendsResult || (ExtendsResult = {}));
function IntoBooleanResult(result) {
  return result === ExtendsResult.False ? result : ExtendsResult.True;
}
function Throw(message) {
  throw new ExtendsResolverError(message);
}
function IsStructuralRight(right) {
  return IsNever2(right) || IsIntersect2(right) || IsUnion2(right) || IsUnknown2(right) || IsAny2(right);
}
function StructuralRight(left, right) {
  return IsNever2(right) ? FromNeverRight(left, right) : IsIntersect2(right) ? FromIntersectRight(left, right) : IsUnion2(right) ? FromUnionRight(left, right) : IsUnknown2(right) ? FromUnknownRight(left, right) : IsAny2(right) ? FromAnyRight(left, right) : Throw("StructuralRight");
}
function FromAnyRight(left, right) {
  return ExtendsResult.True;
}
function FromAny(left, right) {
  return IsIntersect2(right) ? FromIntersectRight(left, right) : IsUnion2(right) && right.anyOf.some((schema) => IsAny2(schema) || IsUnknown2(schema)) ? ExtendsResult.True : IsUnion2(right) ? ExtendsResult.Union : IsUnknown2(right) ? ExtendsResult.True : IsAny2(right) ? ExtendsResult.True : ExtendsResult.Union;
}
function FromArrayRight(left, right) {
  return IsUnknown2(left) ? ExtendsResult.False : IsAny2(left) ? ExtendsResult.Union : IsNever2(left) ? ExtendsResult.True : ExtendsResult.False;
}
function FromArray4(left, right) {
  return IsObject4(right) && IsObjectArrayLike(right) ? ExtendsResult.True : IsStructuralRight(right) ? StructuralRight(left, right) : !IsArray4(right) ? ExtendsResult.False : IntoBooleanResult(Visit3(left.items, right.items));
}
function FromAsyncIterator(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : !IsAsyncIterator4(right) ? ExtendsResult.False : IntoBooleanResult(Visit3(left.items, right.items));
}
function FromBigInt(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : IsRecord2(right) ? FromRecordRight(left, right) : IsBigInt4(right) ? ExtendsResult.True : ExtendsResult.False;
}
function FromBooleanRight(left, right) {
  return IsLiteralBoolean(left) ? ExtendsResult.True : IsBoolean4(left) ? ExtendsResult.True : ExtendsResult.False;
}
function FromBoolean(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : IsRecord2(right) ? FromRecordRight(left, right) : IsBoolean4(right) ? ExtendsResult.True : ExtendsResult.False;
}
function FromConstructor(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : !IsConstructor2(right) ? ExtendsResult.False : left.parameters.length > right.parameters.length ? ExtendsResult.False : !left.parameters.every((schema, index) => IntoBooleanResult(Visit3(right.parameters[index], schema)) === ExtendsResult.True) ? ExtendsResult.False : IntoBooleanResult(Visit3(left.returns, right.returns));
}
function FromDate(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : IsRecord2(right) ? FromRecordRight(left, right) : IsDate4(right) ? ExtendsResult.True : ExtendsResult.False;
}
function FromFunction(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : !IsFunction4(right) ? ExtendsResult.False : left.parameters.length > right.parameters.length ? ExtendsResult.False : !left.parameters.every((schema, index) => IntoBooleanResult(Visit3(right.parameters[index], schema)) === ExtendsResult.True) ? ExtendsResult.False : IntoBooleanResult(Visit3(left.returns, right.returns));
}
function FromIntegerRight(left, right) {
  return IsLiteral2(left) && IsNumber(left.const) ? ExtendsResult.True : IsNumber4(left) || IsInteger3(left) ? ExtendsResult.True : ExtendsResult.False;
}
function FromInteger(left, right) {
  return IsInteger3(right) || IsNumber4(right) ? ExtendsResult.True : IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : IsRecord2(right) ? FromRecordRight(left, right) : ExtendsResult.False;
}
function FromIntersectRight(left, right) {
  return right.allOf.every((schema) => Visit3(left, schema) === ExtendsResult.True) ? ExtendsResult.True : ExtendsResult.False;
}
function FromIntersect4(left, right) {
  return left.allOf.some((schema) => Visit3(schema, right) === ExtendsResult.True) ? ExtendsResult.True : ExtendsResult.False;
}
function FromIterator(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : !IsIterator4(right) ? ExtendsResult.False : IntoBooleanResult(Visit3(left.items, right.items));
}
function FromLiteral2(left, right) {
  return IsLiteral2(right) && right.const === left.const ? ExtendsResult.True : IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : IsRecord2(right) ? FromRecordRight(left, right) : IsString4(right) ? FromStringRight(left, right) : IsNumber4(right) ? FromNumberRight(left, right) : IsInteger3(right) ? FromIntegerRight(left, right) : IsBoolean4(right) ? FromBooleanRight(left, right) : ExtendsResult.False;
}
function FromNeverRight(left, right) {
  return ExtendsResult.False;
}
function FromNever(left, right) {
  return ExtendsResult.True;
}
function UnwrapTNot(schema) {
  let [current, depth] = [schema, 0];
  while (!0) {
    if (!IsNot2(current))
      break;
    current = current.not, depth += 1;
  }
  return depth % 2 === 0 ? current : Unknown();
}
function FromNot(left, right) {
  return IsNot2(left) ? Visit3(UnwrapTNot(left), right) : IsNot2(right) ? Visit3(left, UnwrapTNot(right)) : Throw("Invalid fallthrough for Not");
}
function FromNull(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : IsRecord2(right) ? FromRecordRight(left, right) : IsNull4(right) ? ExtendsResult.True : ExtendsResult.False;
}
function FromNumberRight(left, right) {
  return IsLiteralNumber(left) ? ExtendsResult.True : IsNumber4(left) || IsInteger3(left) ? ExtendsResult.True : ExtendsResult.False;
}
function FromNumber(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : IsRecord2(right) ? FromRecordRight(left, right) : IsInteger3(right) || IsNumber4(right) ? ExtendsResult.True : ExtendsResult.False;
}
function IsObjectPropertyCount(schema, count) {
  return Object.getOwnPropertyNames(schema.properties).length === count;
}
function IsObjectStringLike(schema) {
  return IsObjectArrayLike(schema);
}
function IsObjectSymbolLike(schema) {
  return IsObjectPropertyCount(schema, 0) || IsObjectPropertyCount(schema, 1) && "description" in schema.properties && IsUnion2(schema.properties.description) && schema.properties.description.anyOf.length === 2 && (IsString4(schema.properties.description.anyOf[0]) && IsUndefined4(schema.properties.description.anyOf[1]) || IsString4(schema.properties.description.anyOf[1]) && IsUndefined4(schema.properties.description.anyOf[0]));
}
function IsObjectNumberLike(schema) {
  return IsObjectPropertyCount(schema, 0);
}
function IsObjectBooleanLike(schema) {
  return IsObjectPropertyCount(schema, 0);
}
function IsObjectBigIntLike(schema) {
  return IsObjectPropertyCount(schema, 0);
}
function IsObjectDateLike(schema) {
  return IsObjectPropertyCount(schema, 0);
}
function IsObjectUint8ArrayLike(schema) {
  return IsObjectArrayLike(schema);
}
function IsObjectFunctionLike(schema) {
  let length = Number2();
  return IsObjectPropertyCount(schema, 0) || IsObjectPropertyCount(schema, 1) && "length" in schema.properties && IntoBooleanResult(Visit3(schema.properties.length, length)) === ExtendsResult.True;
}
function IsObjectConstructorLike(schema) {
  return IsObjectPropertyCount(schema, 0);
}
function IsObjectArrayLike(schema) {
  let length = Number2();
  return IsObjectPropertyCount(schema, 0) || IsObjectPropertyCount(schema, 1) && "length" in schema.properties && IntoBooleanResult(Visit3(schema.properties.length, length)) === ExtendsResult.True;
}
function IsObjectPromiseLike(schema) {
  let then = Function2([Any()], Any());
  return IsObjectPropertyCount(schema, 0) || IsObjectPropertyCount(schema, 1) && "then" in schema.properties && IntoBooleanResult(Visit3(schema.properties.then, then)) === ExtendsResult.True;
}
function Property(left, right) {
  return Visit3(left, right) === ExtendsResult.False ? ExtendsResult.False : IsOptional2(left) && !IsOptional2(right) ? ExtendsResult.False : ExtendsResult.True;
}
function FromObjectRight(left, right) {
  return IsUnknown2(left) ? ExtendsResult.False : IsAny2(left) ? ExtendsResult.Union : IsNever2(left) || IsLiteralString(left) && IsObjectStringLike(right) || IsLiteralNumber(left) && IsObjectNumberLike(right) || IsLiteralBoolean(left) && IsObjectBooleanLike(right) || IsSymbol4(left) && IsObjectSymbolLike(right) || IsBigInt4(left) && IsObjectBigIntLike(right) || IsString4(left) && IsObjectStringLike(right) || IsSymbol4(left) && IsObjectSymbolLike(right) || IsNumber4(left) && IsObjectNumberLike(right) || IsInteger3(left) && IsObjectNumberLike(right) || IsBoolean4(left) && IsObjectBooleanLike(right) || IsUint8Array4(left) && IsObjectUint8ArrayLike(right) || IsDate4(left) && IsObjectDateLike(right) || IsConstructor2(left) && IsObjectConstructorLike(right) || IsFunction4(left) && IsObjectFunctionLike(right) ? ExtendsResult.True : IsRecord2(left) && IsString4(RecordKey(left)) ? (() => right[Hint] === "Record" ? ExtendsResult.True : ExtendsResult.False)() : IsRecord2(left) && IsNumber4(RecordKey(left)) ? (() => IsObjectPropertyCount(right, 0) ? ExtendsResult.True : ExtendsResult.False)() : ExtendsResult.False;
}
function FromObject(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsRecord2(right) ? FromRecordRight(left, right) : !IsObject4(right) ? ExtendsResult.False : (() => {
    for (let key of Object.getOwnPropertyNames(right.properties)) {
      if (!(key in left.properties) && !IsOptional2(right.properties[key]))
        return ExtendsResult.False;
      if (IsOptional2(right.properties[key]))
        return ExtendsResult.True;
      if (Property(left.properties[key], right.properties[key]) === ExtendsResult.False)
        return ExtendsResult.False;
    }
    return ExtendsResult.True;
  })();
}
function FromPromise2(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) && IsObjectPromiseLike(right) ? ExtendsResult.True : !IsPromise3(right) ? ExtendsResult.False : IntoBooleanResult(Visit3(left.item, right.item));
}
function RecordKey(schema) {
  return PatternNumberExact in schema.patternProperties ? Number2() : (PatternStringExact in schema.patternProperties) ? String2() : Throw("Unknown record key pattern");
}
function RecordValue(schema) {
  return PatternNumberExact in schema.patternProperties ? schema.patternProperties[PatternNumberExact] : (PatternStringExact in schema.patternProperties) ? schema.patternProperties[PatternStringExact] : Throw("Unable to get record value schema");
}
function FromRecordRight(left, right) {
  let [Key, Value] = [RecordKey(right), RecordValue(right)];
  return IsLiteralString(left) && IsNumber4(Key) && IntoBooleanResult(Visit3(left, Value)) === ExtendsResult.True ? ExtendsResult.True : IsUint8Array4(left) && IsNumber4(Key) ? Visit3(left, Value) : IsString4(left) && IsNumber4(Key) ? Visit3(left, Value) : IsArray4(left) && IsNumber4(Key) ? Visit3(left, Value) : IsObject4(left) ? (() => {
    for (let key of Object.getOwnPropertyNames(left.properties))
      if (Property(Value, left.properties[key]) === ExtendsResult.False)
        return ExtendsResult.False;
    return ExtendsResult.True;
  })() : ExtendsResult.False;
}
function FromRecord(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : !IsRecord2(right) ? ExtendsResult.False : Visit3(RecordValue(left), RecordValue(right));
}
function FromRegExp(left, right) {
  let L = IsRegExp3(left) ? String2() : left, R = IsRegExp3(right) ? String2() : right;
  return Visit3(L, R);
}
function FromStringRight(left, right) {
  return IsLiteral2(left) && IsString(left.const) ? ExtendsResult.True : IsString4(left) ? ExtendsResult.True : ExtendsResult.False;
}
function FromString(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : IsRecord2(right) ? FromRecordRight(left, right) : IsString4(right) ? ExtendsResult.True : ExtendsResult.False;
}
function FromSymbol(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : IsRecord2(right) ? FromRecordRight(left, right) : IsSymbol4(right) ? ExtendsResult.True : ExtendsResult.False;
}
function FromTemplateLiteral2(left, right) {
  return IsTemplateLiteral2(left) ? Visit3(TemplateLiteralToUnion(left), right) : IsTemplateLiteral2(right) ? Visit3(left, TemplateLiteralToUnion(right)) : Throw("Invalid fallthrough for TemplateLiteral");
}
function IsArrayOfTuple(left, right) {
  return IsArray4(right) && left.items !== void 0 && left.items.every((schema) => Visit3(schema, right.items) === ExtendsResult.True);
}
function FromTupleRight(left, right) {
  return IsNever2(left) ? ExtendsResult.True : IsUnknown2(left) ? ExtendsResult.False : IsAny2(left) ? ExtendsResult.Union : ExtendsResult.False;
}
function FromTuple3(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) && IsObjectArrayLike(right) ? ExtendsResult.True : IsArray4(right) && IsArrayOfTuple(left, right) ? ExtendsResult.True : !IsTuple2(right) ? ExtendsResult.False : IsUndefined(left.items) && !IsUndefined(right.items) || !IsUndefined(left.items) && IsUndefined(right.items) ? ExtendsResult.False : IsUndefined(left.items) && !IsUndefined(right.items) ? ExtendsResult.True : left.items.every((schema, index) => Visit3(schema, right.items[index]) === ExtendsResult.True) ? ExtendsResult.True : ExtendsResult.False;
}
function FromUint8Array(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : IsRecord2(right) ? FromRecordRight(left, right) : IsUint8Array4(right) ? ExtendsResult.True : ExtendsResult.False;
}
function FromUndefined(left, right) {
  return IsStructuralRight(right) ? StructuralRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : IsRecord2(right) ? FromRecordRight(left, right) : IsVoid2(right) ? FromVoidRight(left, right) : IsUndefined4(right) ? ExtendsResult.True : ExtendsResult.False;
}
function FromUnionRight(left, right) {
  return right.anyOf.some((schema) => Visit3(left, schema) === ExtendsResult.True) ? ExtendsResult.True : ExtendsResult.False;
}
function FromUnion6(left, right) {
  return left.anyOf.every((schema) => Visit3(schema, right) === ExtendsResult.True) ? ExtendsResult.True : ExtendsResult.False;
}
function FromUnknownRight(left, right) {
  return ExtendsResult.True;
}
function FromUnknown(left, right) {
  return IsNever2(right) ? FromNeverRight(left, right) : IsIntersect2(right) ? FromIntersectRight(left, right) : IsUnion2(right) ? FromUnionRight(left, right) : IsAny2(right) ? FromAnyRight(left, right) : IsString4(right) ? FromStringRight(left, right) : IsNumber4(right) ? FromNumberRight(left, right) : IsInteger3(right) ? FromIntegerRight(left, right) : IsBoolean4(right) ? FromBooleanRight(left, right) : IsArray4(right) ? FromArrayRight(left, right) : IsTuple2(right) ? FromTupleRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : IsUnknown2(right) ? ExtendsResult.True : ExtendsResult.False;
}
function FromVoidRight(left, right) {
  return IsUndefined4(left) ? ExtendsResult.True : IsUndefined4(left) ? ExtendsResult.True : ExtendsResult.False;
}
function FromVoid(left, right) {
  return IsIntersect2(right) ? FromIntersectRight(left, right) : IsUnion2(right) ? FromUnionRight(left, right) : IsUnknown2(right) ? FromUnknownRight(left, right) : IsAny2(right) ? FromAnyRight(left, right) : IsObject4(right) ? FromObjectRight(left, right) : IsVoid2(right) ? ExtendsResult.True : ExtendsResult.False;
}
function Visit3(left, right) {
  return IsTemplateLiteral2(left) || IsTemplateLiteral2(right) ? FromTemplateLiteral2(left, right) : IsRegExp3(left) || IsRegExp3(right) ? FromRegExp(left, right) : IsNot2(left) || IsNot2(right) ? FromNot(left, right) : IsAny2(left) ? FromAny(left, right) : IsArray4(left) ? FromArray4(left, right) : IsBigInt4(left) ? FromBigInt(left, right) : IsBoolean4(left) ? FromBoolean(left, right) : IsAsyncIterator4(left) ? FromAsyncIterator(left, right) : IsConstructor2(left) ? FromConstructor(left, right) : IsDate4(left) ? FromDate(left, right) : IsFunction4(left) ? FromFunction(left, right) : IsInteger3(left) ? FromInteger(left, right) : IsIntersect2(left) ? FromIntersect4(left, right) : IsIterator4(left) ? FromIterator(left, right) : IsLiteral2(left) ? FromLiteral2(left, right) : IsNever2(left) ? FromNever(left, right) : IsNull4(left) ? FromNull(left, right) : IsNumber4(left) ? FromNumber(left, right) : IsObject4(left) ? FromObject(left, right) : IsRecord2(left) ? FromRecord(left, right) : IsString4(left) ? FromString(left, right) : IsSymbol4(left) ? FromSymbol(left, right) : IsTuple2(left) ? FromTuple3(left, right) : IsPromise3(left) ? FromPromise2(left, right) : IsUint8Array4(left) ? FromUint8Array(left, right) : IsUndefined4(left) ? FromUndefined(left, right) : IsUnion2(left) ? FromUnion6(left, right) : IsUnknown2(left) ? FromUnknown(left, right) : IsVoid2(left) ? FromVoid(left, right) : Throw(`Unknown left type operand '${left[Kind]}'`);
}
function ExtendsCheck(left, right) {
  return Visit3(left, right);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/extends/extends-from-mapped-result.mjs
function FromProperties8(P, Right, True, False, options) {
  let Acc = {};
  for (let K2 of globalThis.Object.getOwnPropertyNames(P))
    Acc[K2] = Extends(P[K2], Right, True, False, Clone(options));
  return Acc;
}
function FromMappedResult6(Left, Right, True, False, options) {
  return FromProperties8(Left.properties, Right, True, False, options);
}
function ExtendsFromMappedResult(Left, Right, True, False, options) {
  let P = FromMappedResult6(Left, Right, True, False, options);
  return MappedResult(P);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/extends/extends.mjs
function ExtendsResolve(left, right, trueType, falseType) {
  let R = ExtendsCheck(left, right);
  return R === ExtendsResult.Union ? Union([trueType, falseType]) : R === ExtendsResult.True ? trueType : falseType;
}
function Extends(L, R, T, F, options) {
  return IsMappedResult(L) ? ExtendsFromMappedResult(L, R, T, F, options) : IsMappedKey(L) ? CreateType(ExtendsFromMappedKey(L, R, T, F, options)) : CreateType(ExtendsResolve(L, R, T, F), options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/extends/extends-from-mapped-key.mjs
function FromPropertyKey(K, U, L, R, options) {
  return {
    [K]: Extends(Literal(K), U, L, R, Clone(options))
  };
}
function FromPropertyKeys(K, U, L, R, options) {
  return K.reduce((Acc, LK) => ({ ...Acc, ...FromPropertyKey(LK, U, L, R, options) }), {});
}
function FromMappedKey2(K, U, L, R, options) {
  return FromPropertyKeys(K.keys, U, L, R, options);
}
function ExtendsFromMappedKey(T, U, L, R, options) {
  let P = FromMappedKey2(T, U, L, R, options);
  return MappedResult(P);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/extends/extends-undefined.mjs
function Intersect2(schema) {
  return schema.allOf.every((schema) => ExtendsUndefinedCheck(schema));
}
function Union2(schema) {
  return schema.anyOf.some((schema) => ExtendsUndefinedCheck(schema));
}
function Not(schema) {
  return !ExtendsUndefinedCheck(schema.not);
}
function ExtendsUndefinedCheck(schema) {
  return schema[Kind] === "Intersect" ? Intersect2(schema) : schema[Kind] === "Union" ? Union2(schema) : schema[Kind] === "Not" ? Not(schema) : schema[Kind] === "Undefined" ? !0 : !1;
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/exclude/exclude-from-template-literal.mjs
function ExcludeFromTemplateLiteral(L, R) {
  return Exclude(TemplateLiteralToUnion(L), R);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/exclude/exclude.mjs
function ExcludeRest(L, R) {
  let excluded = L.filter((inner) => ExtendsCheck(inner, R) === ExtendsResult.False);
  return excluded.length === 1 ? excluded[0] : Union(excluded);
}
function Exclude(L, R, options = {}) {
  if (IsTemplateLiteral(L))
    return CreateType(ExcludeFromTemplateLiteral(L, R), options);
  if (IsMappedResult(L))
    return CreateType(ExcludeFromMappedResult(L, R), options);
  return CreateType(IsUnion(L) ? ExcludeRest(L.anyOf, R) : ExtendsCheck(L, R) !== ExtendsResult.False ? Never() : L, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/exclude/exclude-from-mapped-result.mjs
function FromProperties9(P, U) {
  let Acc = {};
  for (let K2 of globalThis.Object.getOwnPropertyNames(P))
    Acc[K2] = Exclude(P[K2], U);
  return Acc;
}
function FromMappedResult7(R, T) {
  return FromProperties9(R.properties, T);
}
function ExcludeFromMappedResult(R, T) {
  let P = FromMappedResult7(R, T);
  return MappedResult(P);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/extract/extract-from-template-literal.mjs
function ExtractFromTemplateLiteral(L, R) {
  return Extract(TemplateLiteralToUnion(L), R);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/extract/extract.mjs
function ExtractRest(L, R) {
  let extracted = L.filter((inner) => ExtendsCheck(inner, R) !== ExtendsResult.False);
  return extracted.length === 1 ? extracted[0] : Union(extracted);
}
function Extract(L, R, options) {
  if (IsTemplateLiteral(L))
    return CreateType(ExtractFromTemplateLiteral(L, R), options);
  if (IsMappedResult(L))
    return CreateType(ExtractFromMappedResult(L, R), options);
  return CreateType(IsUnion(L) ? ExtractRest(L.anyOf, R) : ExtendsCheck(L, R) !== ExtendsResult.False ? L : Never(), options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/extract/extract-from-mapped-result.mjs
function FromProperties10(P, T) {
  let Acc = {};
  for (let K2 of globalThis.Object.getOwnPropertyNames(P))
    Acc[K2] = Extract(P[K2], T);
  return Acc;
}
function FromMappedResult8(R, T) {
  return FromProperties10(R.properties, T);
}
function ExtractFromMappedResult(R, T) {
  let P = FromMappedResult8(R, T);
  return MappedResult(P);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/instance-type/instance-type.mjs
function InstanceType(schema, options) {
  return IsConstructor(schema) ? CreateType(schema.returns, options) : Never(options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/readonly-optional/readonly-optional.mjs
function ReadonlyOptional(schema) {
  return Readonly(Optional(schema));
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/record/record.mjs
function RecordCreateFromPattern(pattern, T, options) {
  return CreateType({ [Kind]: "Record", type: "object", patternProperties: { [pattern]: T } }, options);
}
function RecordCreateFromKeys(K, T, options) {
  let result = {};
  for (let K2 of K)
    result[K2] = T;
  return Object2(result, { ...options, [Hint]: "Record" });
}
function FromTemplateLiteralKey(K, T, options) {
  return IsTemplateLiteralFinite(K) ? RecordCreateFromKeys(IndexPropertyKeys(K), T, options) : RecordCreateFromPattern(K.pattern, T, options);
}
function FromUnionKey(key, type, options) {
  return RecordCreateFromKeys(IndexPropertyKeys(Union(key)), type, options);
}
function FromLiteralKey(key, type, options) {
  return RecordCreateFromKeys([key.toString()], type, options);
}
function FromRegExpKey(key, type, options) {
  return RecordCreateFromPattern(key.source, type, options);
}
function FromStringKey(key, type, options) {
  let pattern = IsUndefined(key.pattern) ? PatternStringExact : key.pattern;
  return RecordCreateFromPattern(pattern, type, options);
}
function FromAnyKey(_, type, options) {
  return RecordCreateFromPattern(PatternStringExact, type, options);
}
function FromNeverKey(_key, type, options) {
  return RecordCreateFromPattern(PatternNeverExact, type, options);
}
function FromBooleanKey(_key, type, options) {
  return Object2({ true: type, false: type }, options);
}
function FromIntegerKey(_key, type, options) {
  return RecordCreateFromPattern(PatternNumberExact, type, options);
}
function FromNumberKey(_, type, options) {
  return RecordCreateFromPattern(PatternNumberExact, type, options);
}
function Record(key, type, options = {}) {
  return IsUnion(key) ? FromUnionKey(key.anyOf, type, options) : IsTemplateLiteral(key) ? FromTemplateLiteralKey(key, type, options) : IsLiteral(key) ? FromLiteralKey(key.const, type, options) : IsBoolean3(key) ? FromBooleanKey(key, type, options) : IsInteger2(key) ? FromIntegerKey(key, type, options) : IsNumber3(key) ? FromNumberKey(key, type, options) : IsRegExp2(key) ? FromRegExpKey(key, type, options) : IsString3(key) ? FromStringKey(key, type, options) : IsAny(key) ? FromAnyKey(key, type, options) : IsNever(key) ? FromNeverKey(key, type, options) : Never(options);
}
function RecordPattern(record) {
  return globalThis.Object.getOwnPropertyNames(record.patternProperties)[0];
}
function RecordKey2(type) {
  let pattern = RecordPattern(type);
  return pattern === PatternStringExact ? String2() : pattern === PatternNumberExact ? Number2() : String2({ pattern });
}
function RecordValue2(type) {
  return type.patternProperties[RecordPattern(type)];
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/instantiate/instantiate.mjs
function FromConstructor2(args, type) {
  return type.parameters = FromTypes(args, type.parameters), type.returns = FromType(args, type.returns), type;
}
function FromFunction2(args, type) {
  return type.parameters = FromTypes(args, type.parameters), type.returns = FromType(args, type.returns), type;
}
function FromIntersect5(args, type) {
  return type.allOf = FromTypes(args, type.allOf), type;
}
function FromUnion7(args, type) {
  return type.anyOf = FromTypes(args, type.anyOf), type;
}
function FromTuple4(args, type) {
  if (IsUndefined(type.items))
    return type;
  return type.items = FromTypes(args, type.items), type;
}
function FromArray5(args, type) {
  return type.items = FromType(args, type.items), type;
}
function FromAsyncIterator2(args, type) {
  return type.items = FromType(args, type.items), type;
}
function FromIterator2(args, type) {
  return type.items = FromType(args, type.items), type;
}
function FromPromise3(args, type) {
  return type.item = FromType(args, type.item), type;
}
function FromObject2(args, type) {
  let mappedProperties = FromProperties11(args, type.properties);
  return { ...type, ...Object2(mappedProperties) };
}
function FromRecord2(args, type) {
  let mappedKey = FromType(args, RecordKey2(type)), mappedValue = FromType(args, RecordValue2(type)), result = Record(mappedKey, mappedValue);
  return { ...type, ...result };
}
function FromArgument(args, argument) {
  return argument.index in args ? args[argument.index] : Unknown();
}
function FromProperty2(args, type) {
  let isReadonly = IsReadonly(type), isOptional = IsOptional(type), mapped = FromType(args, type);
  return isReadonly && isOptional ? ReadonlyOptional(mapped) : isReadonly && !isOptional ? Readonly(mapped) : !isReadonly && isOptional ? Optional(mapped) : mapped;
}
function FromProperties11(args, properties) {
  return globalThis.Object.getOwnPropertyNames(properties).reduce((result, key) => ({ ...result, [key]: FromProperty2(args, properties[key]) }), {});
}
function FromTypes(args, types) {
  return types.map((type) => FromType(args, type));
}
function FromType(args, type) {
  return IsConstructor(type) ? FromConstructor2(args, type) : IsFunction3(type) ? FromFunction2(args, type) : IsIntersect(type) ? FromIntersect5(args, type) : IsUnion(type) ? FromUnion7(args, type) : IsTuple(type) ? FromTuple4(args, type) : IsArray3(type) ? FromArray5(args, type) : IsAsyncIterator3(type) ? FromAsyncIterator2(args, type) : IsIterator3(type) ? FromIterator2(args, type) : IsPromise2(type) ? FromPromise3(args, type) : IsObject3(type) ? FromObject2(args, type) : IsRecord(type) ? FromRecord2(args, type) : IsArgument(type) ? FromArgument(args, type) : type;
}
function Instantiate(type, args) {
  return FromType(args, CloneType(type));
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/integer/integer.mjs
function Integer(options) {
  return CreateType({ [Kind]: "Integer", type: "integer" }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/intrinsic/intrinsic-from-mapped-key.mjs
function MappedIntrinsicPropertyKey(K, M, options) {
  return {
    [K]: Intrinsic(Literal(K), M, Clone(options))
  };
}
function MappedIntrinsicPropertyKeys(K, M, options) {
  return K.reduce((Acc, L) => ({ ...Acc, ...MappedIntrinsicPropertyKey(L, M, options) }), {});
}
function MappedIntrinsicProperties(T, M, options) {
  return MappedIntrinsicPropertyKeys(T.keys, M, options);
}
function IntrinsicFromMappedKey(T, M, options) {
  let P = MappedIntrinsicProperties(T, M, options);
  return MappedResult(P);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/intrinsic/intrinsic.mjs
function ApplyUncapitalize(value) {
  let [first, rest] = [value.slice(0, 1), value.slice(1)];
  return [first.toLowerCase(), rest].join("");
}
function ApplyCapitalize(value) {
  let [first, rest] = [value.slice(0, 1), value.slice(1)];
  return [first.toUpperCase(), rest].join("");
}
function ApplyUppercase(value) {
  return value.toUpperCase();
}
function ApplyLowercase(value) {
  return value.toLowerCase();
}
function FromTemplateLiteral3(schema, mode, options) {
  let expression = TemplateLiteralParseExact(schema.pattern);
  if (!IsTemplateLiteralExpressionFinite(expression))
    return { ...schema, pattern: FromLiteralValue(schema.pattern, mode) };
  let literals = [...TemplateLiteralExpressionGenerate(expression)].map((value) => Literal(value)), mapped = FromRest5(literals, mode), union = Union(mapped);
  return TemplateLiteral([union], options);
}
function FromLiteralValue(value, mode) {
  return typeof value === "string" ? mode === "Uncapitalize" ? ApplyUncapitalize(value) : mode === "Capitalize" ? ApplyCapitalize(value) : mode === "Uppercase" ? ApplyUppercase(value) : mode === "Lowercase" ? ApplyLowercase(value) : value : value.toString();
}
function FromRest5(T, M) {
  return T.map((L) => Intrinsic(L, M));
}
function Intrinsic(schema, mode, options = {}) {
  return IsMappedKey(schema) ? IntrinsicFromMappedKey(schema, mode, options) : IsTemplateLiteral(schema) ? FromTemplateLiteral3(schema, mode, options) : IsUnion(schema) ? Union(FromRest5(schema.anyOf, mode), options) : IsLiteral(schema) ? Literal(FromLiteralValue(schema.const, mode), options) : CreateType(schema, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/intrinsic/capitalize.mjs
function Capitalize(T, options = {}) {
  return Intrinsic(T, "Capitalize", options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/intrinsic/lowercase.mjs
function Lowercase(T, options = {}) {
  return Intrinsic(T, "Lowercase", options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/intrinsic/uncapitalize.mjs
function Uncapitalize(T, options = {}) {
  return Intrinsic(T, "Uncapitalize", options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/intrinsic/uppercase.mjs
function Uppercase(T, options = {}) {
  return Intrinsic(T, "Uppercase", options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/omit/omit-from-mapped-result.mjs
function FromProperties12(properties, propertyKeys, options) {
  let result = {};
  for (let K2 of globalThis.Object.getOwnPropertyNames(properties))
    result[K2] = Omit(properties[K2], propertyKeys, Clone(options));
  return result;
}
function FromMappedResult9(mappedResult, propertyKeys, options) {
  return FromProperties12(mappedResult.properties, propertyKeys, options);
}
function OmitFromMappedResult(mappedResult, propertyKeys, options) {
  let properties = FromMappedResult9(mappedResult, propertyKeys, options);
  return MappedResult(properties);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/omit/omit.mjs
function FromIntersect6(types, propertyKeys) {
  return types.map((type) => OmitResolve(type, propertyKeys));
}
function FromUnion8(types, propertyKeys) {
  return types.map((type) => OmitResolve(type, propertyKeys));
}
function FromProperty3(properties, key) {
  let { [key]: _, ...R } = properties;
  return R;
}
function FromProperties13(properties, propertyKeys) {
  return propertyKeys.reduce((T, K2) => FromProperty3(T, K2), properties);
}
function FromObject3(properties, propertyKeys) {
  let options = Discard(properties, [TransformKind, "$id", "required", "properties"]), omittedProperties = FromProperties13(properties.properties, propertyKeys);
  return Object2(omittedProperties, options);
}
function UnionFromPropertyKeys(propertyKeys) {
  let result = propertyKeys.reduce((result, key) => IsLiteralValue(key) ? [...result, Literal(key)] : result, []);
  return Union(result);
}
function OmitResolve(properties, propertyKeys) {
  return IsIntersect(properties) ? Intersect(FromIntersect6(properties.allOf, propertyKeys)) : IsUnion(properties) ? Union(FromUnion8(properties.anyOf, propertyKeys)) : IsObject3(properties) ? FromObject3(properties, propertyKeys) : Object2({});
}
function Omit(type, key, options) {
  let typeKey = IsArray(key) ? UnionFromPropertyKeys(key) : key, propertyKeys = IsSchema(key) ? IndexPropertyKeys(key) : key, isTypeRef = IsRef(type), isKeyRef = IsRef(key);
  return IsMappedResult(type) ? OmitFromMappedResult(type, propertyKeys, options) : IsMappedKey(key) ? OmitFromMappedKey(type, key, options) : isTypeRef && isKeyRef ? Computed("Omit", [type, typeKey], options) : !isTypeRef && isKeyRef ? Computed("Omit", [type, typeKey], options) : isTypeRef && !isKeyRef ? Computed("Omit", [type, typeKey], options) : CreateType({ ...OmitResolve(type, propertyKeys), ...options });
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/omit/omit-from-mapped-key.mjs
function FromPropertyKey2(type, key, options) {
  return { [key]: Omit(type, [key], Clone(options)) };
}
function FromPropertyKeys2(type, propertyKeys, options) {
  return propertyKeys.reduce((Acc, LK) => ({ ...Acc, ...FromPropertyKey2(type, LK, options) }), {});
}
function FromMappedKey3(type, mappedKey, options) {
  return FromPropertyKeys2(type, mappedKey.keys, options);
}
function OmitFromMappedKey(type, mappedKey, options) {
  let properties = FromMappedKey3(type, mappedKey, options);
  return MappedResult(properties);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/pick/pick-from-mapped-result.mjs
function FromProperties14(properties, propertyKeys, options) {
  let result = {};
  for (let K2 of globalThis.Object.getOwnPropertyNames(properties))
    result[K2] = Pick(properties[K2], propertyKeys, Clone(options));
  return result;
}
function FromMappedResult10(mappedResult, propertyKeys, options) {
  return FromProperties14(mappedResult.properties, propertyKeys, options);
}
function PickFromMappedResult(mappedResult, propertyKeys, options) {
  let properties = FromMappedResult10(mappedResult, propertyKeys, options);
  return MappedResult(properties);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/pick/pick.mjs
function FromIntersect7(types, propertyKeys) {
  return types.map((type) => PickResolve(type, propertyKeys));
}
function FromUnion9(types, propertyKeys) {
  return types.map((type) => PickResolve(type, propertyKeys));
}
function FromProperties15(properties, propertyKeys) {
  let result = {};
  for (let K2 of propertyKeys)
    if (K2 in properties)
      result[K2] = properties[K2];
  return result;
}
function FromObject4(T, K) {
  let options = Discard(T, [TransformKind, "$id", "required", "properties"]), properties = FromProperties15(T.properties, K);
  return Object2(properties, options);
}
function UnionFromPropertyKeys2(propertyKeys) {
  let result = propertyKeys.reduce((result, key) => IsLiteralValue(key) ? [...result, Literal(key)] : result, []);
  return Union(result);
}
function PickResolve(properties, propertyKeys) {
  return IsIntersect(properties) ? Intersect(FromIntersect7(properties.allOf, propertyKeys)) : IsUnion(properties) ? Union(FromUnion9(properties.anyOf, propertyKeys)) : IsObject3(properties) ? FromObject4(properties, propertyKeys) : Object2({});
}
function Pick(type, key, options) {
  let typeKey = IsArray(key) ? UnionFromPropertyKeys2(key) : key, propertyKeys = IsSchema(key) ? IndexPropertyKeys(key) : key, isTypeRef = IsRef(type), isKeyRef = IsRef(key);
  return IsMappedResult(type) ? PickFromMappedResult(type, propertyKeys, options) : IsMappedKey(key) ? PickFromMappedKey(type, key, options) : isTypeRef && isKeyRef ? Computed("Pick", [type, typeKey], options) : !isTypeRef && isKeyRef ? Computed("Pick", [type, typeKey], options) : isTypeRef && !isKeyRef ? Computed("Pick", [type, typeKey], options) : CreateType({ ...PickResolve(type, propertyKeys), ...options });
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/pick/pick-from-mapped-key.mjs
function FromPropertyKey3(type, key, options) {
  return {
    [key]: Pick(type, [key], Clone(options))
  };
}
function FromPropertyKeys3(type, propertyKeys, options) {
  return propertyKeys.reduce((result, leftKey) => ({ ...result, ...FromPropertyKey3(type, leftKey, options) }), {});
}
function FromMappedKey4(type, mappedKey, options) {
  return FromPropertyKeys3(type, mappedKey.keys, options);
}
function PickFromMappedKey(type, mappedKey, options) {
  let properties = FromMappedKey4(type, mappedKey, options);
  return MappedResult(properties);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/partial/partial.mjs
function FromComputed3(target, parameters) {
  return Computed("Partial", [Computed(target, parameters)]);
}
function FromRef3($ref) {
  return Computed("Partial", [Ref($ref)]);
}
function FromProperties16(properties) {
  let partialProperties = {};
  for (let K of globalThis.Object.getOwnPropertyNames(properties))
    partialProperties[K] = Optional(properties[K]);
  return partialProperties;
}
function FromObject5(type) {
  let options = Discard(type, [TransformKind, "$id", "required", "properties"]), properties = FromProperties16(type.properties);
  return Object2(properties, options);
}
function FromRest6(types) {
  return types.map((type) => PartialResolve(type));
}
function PartialResolve(type) {
  return IsComputed(type) ? FromComputed3(type.target, type.parameters) : IsRef(type) ? FromRef3(type.$ref) : IsIntersect(type) ? Intersect(FromRest6(type.allOf)) : IsUnion(type) ? Union(FromRest6(type.anyOf)) : IsObject3(type) ? FromObject5(type) : IsBigInt3(type) ? type : IsBoolean3(type) ? type : IsInteger2(type) ? type : IsLiteral(type) ? type : IsNull3(type) ? type : IsNumber3(type) ? type : IsString3(type) ? type : IsSymbol3(type) ? type : IsUndefined3(type) ? type : Object2({});
}
function Partial(type, options) {
  if (IsMappedResult(type))
    return PartialFromMappedResult(type, options);
  else
    return CreateType({ ...PartialResolve(type), ...options });
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/partial/partial-from-mapped-result.mjs
function FromProperties17(K, options) {
  let Acc = {};
  for (let K2 of globalThis.Object.getOwnPropertyNames(K))
    Acc[K2] = Partial(K[K2], Clone(options));
  return Acc;
}
function FromMappedResult11(R, options) {
  return FromProperties17(R.properties, options);
}
function PartialFromMappedResult(R, options) {
  let P = FromMappedResult11(R, options);
  return MappedResult(P);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/required/required.mjs
function FromComputed4(target, parameters) {
  return Computed("Required", [Computed(target, parameters)]);
}
function FromRef4($ref) {
  return Computed("Required", [Ref($ref)]);
}
function FromProperties18(properties) {
  let requiredProperties = {};
  for (let K of globalThis.Object.getOwnPropertyNames(properties))
    requiredProperties[K] = Discard(properties[K], [OptionalKind]);
  return requiredProperties;
}
function FromObject6(type) {
  let options = Discard(type, [TransformKind, "$id", "required", "properties"]), properties = FromProperties18(type.properties);
  return Object2(properties, options);
}
function FromRest7(types) {
  return types.map((type) => RequiredResolve(type));
}
function RequiredResolve(type) {
  return IsComputed(type) ? FromComputed4(type.target, type.parameters) : IsRef(type) ? FromRef4(type.$ref) : IsIntersect(type) ? Intersect(FromRest7(type.allOf)) : IsUnion(type) ? Union(FromRest7(type.anyOf)) : IsObject3(type) ? FromObject6(type) : IsBigInt3(type) ? type : IsBoolean3(type) ? type : IsInteger2(type) ? type : IsLiteral(type) ? type : IsNull3(type) ? type : IsNumber3(type) ? type : IsString3(type) ? type : IsSymbol3(type) ? type : IsUndefined3(type) ? type : Object2({});
}
function Required(type, options) {
  if (IsMappedResult(type))
    return RequiredFromMappedResult(type, options);
  else
    return CreateType({ ...RequiredResolve(type), ...options });
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/required/required-from-mapped-result.mjs
function FromProperties19(P, options) {
  let Acc = {};
  for (let K2 of globalThis.Object.getOwnPropertyNames(P))
    Acc[K2] = Required(P[K2], options);
  return Acc;
}
function FromMappedResult12(R, options) {
  return FromProperties19(R.properties, options);
}
function RequiredFromMappedResult(R, options) {
  let P = FromMappedResult12(R, options);
  return MappedResult(P);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/module/compute.mjs
function DereferenceParameters(moduleProperties, types) {
  return types.map((type) => IsRef(type) ? Dereference(moduleProperties, type.$ref) : FromType2(moduleProperties, type));
}
function Dereference(moduleProperties, ref) {
  return ref in moduleProperties ? IsRef(moduleProperties[ref]) ? Dereference(moduleProperties, moduleProperties[ref].$ref) : FromType2(moduleProperties, moduleProperties[ref]) : Never();
}
function FromAwaited(parameters) {
  return Awaited(parameters[0]);
}
function FromIndex(parameters) {
  return Index(parameters[0], parameters[1]);
}
function FromKeyOf(parameters) {
  return KeyOf(parameters[0]);
}
function FromPartial(parameters) {
  return Partial(parameters[0]);
}
function FromOmit(parameters) {
  return Omit(parameters[0], parameters[1]);
}
function FromPick(parameters) {
  return Pick(parameters[0], parameters[1]);
}
function FromRequired(parameters) {
  return Required(parameters[0]);
}
function FromComputed5(moduleProperties, target, parameters) {
  let dereferenced = DereferenceParameters(moduleProperties, parameters);
  return target === "Awaited" ? FromAwaited(dereferenced) : target === "Index" ? FromIndex(dereferenced) : target === "KeyOf" ? FromKeyOf(dereferenced) : target === "Partial" ? FromPartial(dereferenced) : target === "Omit" ? FromOmit(dereferenced) : target === "Pick" ? FromPick(dereferenced) : target === "Required" ? FromRequired(dereferenced) : Never();
}
function FromArray6(moduleProperties, type) {
  return Array2(FromType2(moduleProperties, type));
}
function FromAsyncIterator3(moduleProperties, type) {
  return AsyncIterator(FromType2(moduleProperties, type));
}
function FromConstructor3(moduleProperties, parameters, instanceType) {
  return Constructor(FromTypes2(moduleProperties, parameters), FromType2(moduleProperties, instanceType));
}
function FromFunction3(moduleProperties, parameters, returnType) {
  return Function2(FromTypes2(moduleProperties, parameters), FromType2(moduleProperties, returnType));
}
function FromIntersect8(moduleProperties, types) {
  return Intersect(FromTypes2(moduleProperties, types));
}
function FromIterator3(moduleProperties, type) {
  return Iterator(FromType2(moduleProperties, type));
}
function FromObject7(moduleProperties, properties) {
  return Object2(globalThis.Object.keys(properties).reduce((result, key) => ({ ...result, [key]: FromType2(moduleProperties, properties[key]) }), {}));
}
function FromRecord3(moduleProperties, type) {
  let [value, pattern] = [FromType2(moduleProperties, RecordValue2(type)), RecordPattern(type)], result = CloneType(type);
  return result.patternProperties[pattern] = value, result;
}
function FromTransform(moduleProperties, transform) {
  return IsRef(transform) ? { ...Dereference(moduleProperties, transform.$ref), [TransformKind]: transform[TransformKind] } : transform;
}
function FromTuple5(moduleProperties, types) {
  return Tuple(FromTypes2(moduleProperties, types));
}
function FromUnion10(moduleProperties, types) {
  return Union(FromTypes2(moduleProperties, types));
}
function FromTypes2(moduleProperties, types) {
  return types.map((type) => FromType2(moduleProperties, type));
}
function FromType2(moduleProperties, type) {
  return IsOptional(type) ? CreateType(FromType2(moduleProperties, Discard(type, [OptionalKind])), type) : IsReadonly(type) ? CreateType(FromType2(moduleProperties, Discard(type, [ReadonlyKind])), type) : IsTransform(type) ? CreateType(FromTransform(moduleProperties, type), type) : IsArray3(type) ? CreateType(FromArray6(moduleProperties, type.items), type) : IsAsyncIterator3(type) ? CreateType(FromAsyncIterator3(moduleProperties, type.items), type) : IsComputed(type) ? CreateType(FromComputed5(moduleProperties, type.target, type.parameters)) : IsConstructor(type) ? CreateType(FromConstructor3(moduleProperties, type.parameters, type.returns), type) : IsFunction3(type) ? CreateType(FromFunction3(moduleProperties, type.parameters, type.returns), type) : IsIntersect(type) ? CreateType(FromIntersect8(moduleProperties, type.allOf), type) : IsIterator3(type) ? CreateType(FromIterator3(moduleProperties, type.items), type) : IsObject3(type) ? CreateType(FromObject7(moduleProperties, type.properties), type) : IsRecord(type) ? CreateType(FromRecord3(moduleProperties, type)) : IsTuple(type) ? CreateType(FromTuple5(moduleProperties, type.items || []), type) : IsUnion(type) ? CreateType(FromUnion10(moduleProperties, type.anyOf), type) : type;
}
function ComputeType(moduleProperties, key) {
  return key in moduleProperties ? FromType2(moduleProperties, moduleProperties[key]) : Never();
}
function ComputeModuleProperties(moduleProperties) {
  return globalThis.Object.getOwnPropertyNames(moduleProperties).reduce((result, key) => ({ ...result, [key]: ComputeType(moduleProperties, key) }), {});
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/module/module.mjs
class TModule {
  constructor($defs) {
    let computed = ComputeModuleProperties($defs), identified = this.WithIdentifiers(computed);
    this.$defs = identified;
  }
  Import(key, options) {
    let $defs = { ...this.$defs, [key]: CreateType(this.$defs[key], options) };
    return CreateType({ [Kind]: "Import", $defs, $ref: key });
  }
  WithIdentifiers($defs) {
    return globalThis.Object.getOwnPropertyNames($defs).reduce((result, key) => ({ ...result, [key]: { ...$defs[key], $id: key } }), {});
  }
}
function Module(properties) {
  return new TModule(properties);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/not/not.mjs
function Not2(type, options) {
  return CreateType({ [Kind]: "Not", not: type }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/parameters/parameters.mjs
function Parameters(schema, options) {
  return IsFunction3(schema) ? Tuple(schema.parameters, options) : Never();
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/recursive/recursive.mjs
var Ordinal = 0;
function Recursive(callback, options = {}) {
  if (IsUndefined(options.$id))
    options.$id = `T${Ordinal++}`;
  let thisType = CloneType(callback({ [Kind]: "This", $ref: `${options.$id}` }));
  return thisType.$id = options.$id, CreateType({ [Hint]: "Recursive", ...thisType }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/regexp/regexp.mjs
function RegExp2(unresolved, options) {
  let expr = IsString(unresolved) ? new globalThis.RegExp(unresolved) : unresolved;
  return CreateType({ [Kind]: "RegExp", type: "RegExp", source: expr.source, flags: expr.flags }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/rest/rest.mjs
function RestResolve(T) {
  return IsIntersect(T) ? T.allOf : IsUnion(T) ? T.anyOf : IsTuple(T) ? T.items ?? [] : [];
}
function Rest(T) {
  return RestResolve(T);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/return-type/return-type.mjs
function ReturnType(schema, options) {
  return IsFunction3(schema) ? CreateType(schema.returns, options) : Never(options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/transform/transform.mjs
class TransformDecodeBuilder {
  constructor(schema) {
    this.schema = schema;
  }
  Decode(decode) {
    return new TransformEncodeBuilder(this.schema, decode);
  }
}

class TransformEncodeBuilder {
  constructor(schema, decode) {
    this.schema = schema, this.decode = decode;
  }
  EncodeTransform(encode, schema) {
    let Codec = { Encode: (value) => schema[TransformKind].Encode(encode(value)), Decode: (value) => this.decode(schema[TransformKind].Decode(value)) };
    return { ...schema, [TransformKind]: Codec };
  }
  EncodeSchema(encode, schema) {
    let Codec = { Decode: this.decode, Encode: encode };
    return { ...schema, [TransformKind]: Codec };
  }
  Encode(encode) {
    return IsTransform(this.schema) ? this.EncodeTransform(encode, this.schema) : this.EncodeSchema(encode, this.schema);
  }
}
function Transform(schema) {
  return new TransformDecodeBuilder(schema);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/unsafe/unsafe.mjs
function Unsafe(options = {}) {
  return CreateType({ [Kind]: options[Kind] ?? "Unsafe" }, options);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/void/void.mjs
function Void(options) {
  return CreateType({ [Kind]: "Void", type: "void" }, options);
}
// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/type/type/index.mjs
var Type = exports_type3;

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/errors/function.mjs
function DefaultErrorFunction(error) {
  switch (error.errorType) {
    case ValueErrorType.ArrayContains:
      return "Expected array to contain at least one matching value";
    case ValueErrorType.ArrayMaxContains:
      return `Expected array to contain no more than ${error.schema.maxContains} matching values`;
    case ValueErrorType.ArrayMinContains:
      return `Expected array to contain at least ${error.schema.minContains} matching values`;
    case ValueErrorType.ArrayMaxItems:
      return `Expected array length to be less or equal to ${error.schema.maxItems}`;
    case ValueErrorType.ArrayMinItems:
      return `Expected array length to be greater or equal to ${error.schema.minItems}`;
    case ValueErrorType.ArrayUniqueItems:
      return "Expected array elements to be unique";
    case ValueErrorType.Array:
      return "Expected array";
    case ValueErrorType.AsyncIterator:
      return "Expected AsyncIterator";
    case ValueErrorType.BigIntExclusiveMaximum:
      return `Expected bigint to be less than ${error.schema.exclusiveMaximum}`;
    case ValueErrorType.BigIntExclusiveMinimum:
      return `Expected bigint to be greater than ${error.schema.exclusiveMinimum}`;
    case ValueErrorType.BigIntMaximum:
      return `Expected bigint to be less or equal to ${error.schema.maximum}`;
    case ValueErrorType.BigIntMinimum:
      return `Expected bigint to be greater or equal to ${error.schema.minimum}`;
    case ValueErrorType.BigIntMultipleOf:
      return `Expected bigint to be a multiple of ${error.schema.multipleOf}`;
    case ValueErrorType.BigInt:
      return "Expected bigint";
    case ValueErrorType.Boolean:
      return "Expected boolean";
    case ValueErrorType.DateExclusiveMinimumTimestamp:
      return `Expected Date timestamp to be greater than ${error.schema.exclusiveMinimumTimestamp}`;
    case ValueErrorType.DateExclusiveMaximumTimestamp:
      return `Expected Date timestamp to be less than ${error.schema.exclusiveMaximumTimestamp}`;
    case ValueErrorType.DateMinimumTimestamp:
      return `Expected Date timestamp to be greater or equal to ${error.schema.minimumTimestamp}`;
    case ValueErrorType.DateMaximumTimestamp:
      return `Expected Date timestamp to be less or equal to ${error.schema.maximumTimestamp}`;
    case ValueErrorType.DateMultipleOfTimestamp:
      return `Expected Date timestamp to be a multiple of ${error.schema.multipleOfTimestamp}`;
    case ValueErrorType.Date:
      return "Expected Date";
    case ValueErrorType.Function:
      return "Expected function";
    case ValueErrorType.IntegerExclusiveMaximum:
      return `Expected integer to be less than ${error.schema.exclusiveMaximum}`;
    case ValueErrorType.IntegerExclusiveMinimum:
      return `Expected integer to be greater than ${error.schema.exclusiveMinimum}`;
    case ValueErrorType.IntegerMaximum:
      return `Expected integer to be less or equal to ${error.schema.maximum}`;
    case ValueErrorType.IntegerMinimum:
      return `Expected integer to be greater or equal to ${error.schema.minimum}`;
    case ValueErrorType.IntegerMultipleOf:
      return `Expected integer to be a multiple of ${error.schema.multipleOf}`;
    case ValueErrorType.Integer:
      return "Expected integer";
    case ValueErrorType.IntersectUnevaluatedProperties:
      return "Unexpected property";
    case ValueErrorType.Intersect:
      return "Expected all values to match";
    case ValueErrorType.Iterator:
      return "Expected Iterator";
    case ValueErrorType.Literal:
      return `Expected ${typeof error.schema.const === "string" ? `'${error.schema.const}'` : error.schema.const}`;
    case ValueErrorType.Never:
      return "Never";
    case ValueErrorType.Not:
      return "Value should not match";
    case ValueErrorType.Null:
      return "Expected null";
    case ValueErrorType.NumberExclusiveMaximum:
      return `Expected number to be less than ${error.schema.exclusiveMaximum}`;
    case ValueErrorType.NumberExclusiveMinimum:
      return `Expected number to be greater than ${error.schema.exclusiveMinimum}`;
    case ValueErrorType.NumberMaximum:
      return `Expected number to be less or equal to ${error.schema.maximum}`;
    case ValueErrorType.NumberMinimum:
      return `Expected number to be greater or equal to ${error.schema.minimum}`;
    case ValueErrorType.NumberMultipleOf:
      return `Expected number to be a multiple of ${error.schema.multipleOf}`;
    case ValueErrorType.Number:
      return "Expected number";
    case ValueErrorType.Object:
      return "Expected object";
    case ValueErrorType.ObjectAdditionalProperties:
      return "Unexpected property";
    case ValueErrorType.ObjectMaxProperties:
      return `Expected object to have no more than ${error.schema.maxProperties} properties`;
    case ValueErrorType.ObjectMinProperties:
      return `Expected object to have at least ${error.schema.minProperties} properties`;
    case ValueErrorType.ObjectRequiredProperty:
      return "Expected required property";
    case ValueErrorType.Promise:
      return "Expected Promise";
    case ValueErrorType.RegExp:
      return "Expected string to match regular expression";
    case ValueErrorType.StringFormatUnknown:
      return `Unknown format '${error.schema.format}'`;
    case ValueErrorType.StringFormat:
      return `Expected string to match '${error.schema.format}' format`;
    case ValueErrorType.StringMaxLength:
      return `Expected string length less or equal to ${error.schema.maxLength}`;
    case ValueErrorType.StringMinLength:
      return `Expected string length greater or equal to ${error.schema.minLength}`;
    case ValueErrorType.StringPattern:
      return `Expected string to match '${error.schema.pattern}'`;
    case ValueErrorType.String:
      return "Expected string";
    case ValueErrorType.Symbol:
      return "Expected symbol";
    case ValueErrorType.TupleLength:
      return `Expected tuple to have ${error.schema.maxItems || 0} elements`;
    case ValueErrorType.Tuple:
      return "Expected tuple";
    case ValueErrorType.Uint8ArrayMaxByteLength:
      return `Expected byte length less or equal to ${error.schema.maxByteLength}`;
    case ValueErrorType.Uint8ArrayMinByteLength:
      return `Expected byte length greater or equal to ${error.schema.minByteLength}`;
    case ValueErrorType.Uint8Array:
      return "Expected Uint8Array";
    case ValueErrorType.Undefined:
      return "Expected undefined";
    case ValueErrorType.Union:
      return "Expected union value";
    case ValueErrorType.Void:
      return "Expected void";
    case ValueErrorType.Kind:
      return `Expected kind '${error.schema[Kind]}'`;
    default:
      return "Unknown error type";
  }
}
var errorFunction = DefaultErrorFunction;
function GetErrorFunction() {
  return errorFunction;
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/value/deref/deref.mjs
class TypeDereferenceError extends TypeBoxError {
  constructor(schema) {
    super(`Unable to dereference schema with $id '${schema.$ref}'`);
    this.schema = schema;
  }
}
function Resolve(schema, references) {
  let target = references.find((target) => target.$id === schema.$ref);
  if (target === void 0)
    throw new TypeDereferenceError(schema);
  return Deref(target, references);
}
function Pushref(schema, references) {
  if (!IsString2(schema.$id) || references.some((target) => target.$id === schema.$id))
    return references;
  return references.push(schema), references;
}
function Deref(schema, references) {
  return schema[Kind] === "This" || schema[Kind] === "Ref" ? Resolve(schema, references) : schema;
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/value/hash/hash.mjs
class ValueHashError extends TypeBoxError {
  constructor(value) {
    super("Unable to hash value");
    this.value = value;
  }
}
var ByteMarker;
(function(ByteMarker) {
  ByteMarker[ByteMarker.Undefined = 0] = "Undefined", ByteMarker[ByteMarker.Null = 1] = "Null", ByteMarker[ByteMarker.Boolean = 2] = "Boolean", ByteMarker[ByteMarker.Number = 3] = "Number", ByteMarker[ByteMarker.String = 4] = "String", ByteMarker[ByteMarker.Object = 5] = "Object", ByteMarker[ByteMarker.Array = 6] = "Array", ByteMarker[ByteMarker.Date = 7] = "Date", ByteMarker[ByteMarker.Uint8Array = 8] = "Uint8Array", ByteMarker[ByteMarker.Symbol = 9] = "Symbol", ByteMarker[ByteMarker.BigInt = 10] = "BigInt";
})(ByteMarker || (ByteMarker = {}));
var Accumulator = BigInt("14695981039346656037"), [Prime, Size] = [BigInt("1099511628211"), BigInt("18446744073709551616")], Bytes = Array.from({ length: 256 }).map((_, i) => BigInt(i)), F64 = new Float64Array(1), F64In = new DataView(F64.buffer), F64Out = new Uint8Array(F64.buffer);
function* NumberToBytes(value) {
  let byteCount = value === 0 ? 1 : Math.ceil(Math.floor(Math.log2(value) + 1) / 8);
  for (let i = 0;i < byteCount; i++)
    yield value >> 8 * (byteCount - 1 - i) & 255;
}
function ArrayType2(value) {
  FNV1A64(ByteMarker.Array);
  for (let item of value)
    Visit4(item);
}
function BooleanType(value) {
  FNV1A64(ByteMarker.Boolean), FNV1A64(value ? 1 : 0);
}
function BigIntType(value) {
  FNV1A64(ByteMarker.BigInt), F64In.setBigInt64(0, value);
  for (let byte of F64Out)
    FNV1A64(byte);
}
function DateType2(value) {
  FNV1A64(ByteMarker.Date), Visit4(value.getTime());
}
function NullType(value) {
  FNV1A64(ByteMarker.Null);
}
function NumberType(value) {
  FNV1A64(ByteMarker.Number), F64In.setFloat64(0, value);
  for (let byte of F64Out)
    FNV1A64(byte);
}
function ObjectType2(value) {
  FNV1A64(ByteMarker.Object);
  for (let key of globalThis.Object.getOwnPropertyNames(value).sort())
    Visit4(key), Visit4(value[key]);
}
function StringType(value) {
  FNV1A64(ByteMarker.String);
  for (let i = 0;i < value.length; i++)
    for (let byte of NumberToBytes(value.charCodeAt(i)))
      FNV1A64(byte);
}
function SymbolType(value) {
  FNV1A64(ByteMarker.Symbol), Visit4(value.description);
}
function Uint8ArrayType2(value) {
  FNV1A64(ByteMarker.Uint8Array);
  for (let i = 0;i < value.length; i++)
    FNV1A64(value[i]);
}
function UndefinedType(value) {
  return FNV1A64(ByteMarker.Undefined);
}
function Visit4(value) {
  if (IsArray2(value))
    return ArrayType2(value);
  if (IsBoolean2(value))
    return BooleanType(value);
  if (IsBigInt2(value))
    return BigIntType(value);
  if (IsDate2(value))
    return DateType2(value);
  if (IsNull2(value))
    return NullType(value);
  if (IsNumber2(value))
    return NumberType(value);
  if (IsObject2(value))
    return ObjectType2(value);
  if (IsString2(value))
    return StringType(value);
  if (IsSymbol2(value))
    return SymbolType(value);
  if (IsUint8Array2(value))
    return Uint8ArrayType2(value);
  if (IsUndefined2(value))
    return UndefinedType(value);
  throw new ValueHashError(value);
}
function FNV1A64(byte) {
  Accumulator = Accumulator ^ Bytes[byte], Accumulator = Accumulator * Prime % Size;
}
function Hash(value) {
  return Accumulator = BigInt("14695981039346656037"), Visit4(value), Accumulator;
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/value/check/check.mjs
class ValueCheckUnknownTypeError extends TypeBoxError {
  constructor(schema) {
    super("Unknown type");
    this.schema = schema;
  }
}
function IsAnyOrUnknown(schema) {
  return schema[Kind] === "Any" || schema[Kind] === "Unknown";
}
function IsDefined(value) {
  return value !== void 0;
}
function FromAny2(schema, references, value) {
  return !0;
}
function FromArgument2(schema, references, value) {
  return !0;
}
function FromArray7(schema, references, value) {
  if (!IsArray2(value))
    return !1;
  if (IsDefined(schema.minItems) && !(value.length >= schema.minItems))
    return !1;
  if (IsDefined(schema.maxItems) && !(value.length <= schema.maxItems))
    return !1;
  if (!value.every((value) => Visit5(schema.items, references, value)))
    return !1;
  if (schema.uniqueItems === !0 && !function() {
    let set2 = /* @__PURE__ */ new Set;
    for (let element of value) {
      let hashed = Hash(element);
      if (set2.has(hashed))
        return !1;
      else
        set2.add(hashed);
    }
    return !0;
  }())
    return !1;
  if (!(IsDefined(schema.contains) || IsNumber2(schema.minContains) || IsNumber2(schema.maxContains)))
    return !0;
  let containsSchema = IsDefined(schema.contains) ? schema.contains : Never(), containsCount = value.reduce((acc, value) => Visit5(containsSchema, references, value) ? acc + 1 : acc, 0);
  if (containsCount === 0)
    return !1;
  if (IsNumber2(schema.minContains) && containsCount < schema.minContains)
    return !1;
  if (IsNumber2(schema.maxContains) && containsCount > schema.maxContains)
    return !1;
  return !0;
}
function FromAsyncIterator4(schema, references, value) {
  return IsAsyncIterator2(value);
}
function FromBigInt2(schema, references, value) {
  if (!IsBigInt2(value))
    return !1;
  if (IsDefined(schema.exclusiveMaximum) && !(value < schema.exclusiveMaximum))
    return !1;
  if (IsDefined(schema.exclusiveMinimum) && !(value > schema.exclusiveMinimum))
    return !1;
  if (IsDefined(schema.maximum) && !(value <= schema.maximum))
    return !1;
  if (IsDefined(schema.minimum) && !(value >= schema.minimum))
    return !1;
  if (IsDefined(schema.multipleOf) && value % schema.multipleOf !== BigInt(0))
    return !1;
  return !0;
}
function FromBoolean2(schema, references, value) {
  return IsBoolean2(value);
}
function FromConstructor4(schema, references, value) {
  return Visit5(schema.returns, references, value.prototype);
}
function FromDate2(schema, references, value) {
  if (!IsDate2(value))
    return !1;
  if (IsDefined(schema.exclusiveMaximumTimestamp) && !(value.getTime() < schema.exclusiveMaximumTimestamp))
    return !1;
  if (IsDefined(schema.exclusiveMinimumTimestamp) && !(value.getTime() > schema.exclusiveMinimumTimestamp))
    return !1;
  if (IsDefined(schema.maximumTimestamp) && !(value.getTime() <= schema.maximumTimestamp))
    return !1;
  if (IsDefined(schema.minimumTimestamp) && !(value.getTime() >= schema.minimumTimestamp))
    return !1;
  if (IsDefined(schema.multipleOfTimestamp) && value.getTime() % schema.multipleOfTimestamp !== 0)
    return !1;
  return !0;
}
function FromFunction4(schema, references, value) {
  return IsFunction2(value);
}
function FromImport(schema, references, value) {
  let definitions = globalThis.Object.values(schema.$defs), target = schema.$defs[schema.$ref];
  return Visit5(target, [...references, ...definitions], value);
}
function FromInteger2(schema, references, value) {
  if (!IsInteger(value))
    return !1;
  if (IsDefined(schema.exclusiveMaximum) && !(value < schema.exclusiveMaximum))
    return !1;
  if (IsDefined(schema.exclusiveMinimum) && !(value > schema.exclusiveMinimum))
    return !1;
  if (IsDefined(schema.maximum) && !(value <= schema.maximum))
    return !1;
  if (IsDefined(schema.minimum) && !(value >= schema.minimum))
    return !1;
  if (IsDefined(schema.multipleOf) && value % schema.multipleOf !== 0)
    return !1;
  return !0;
}
function FromIntersect9(schema, references, value) {
  let check1 = schema.allOf.every((schema) => Visit5(schema, references, value));
  if (schema.unevaluatedProperties === !1) {
    let keyPattern = new RegExp(KeyOfPattern(schema)), check2 = Object.getOwnPropertyNames(value).every((key) => keyPattern.test(key));
    return check1 && check2;
  } else if (IsSchema(schema.unevaluatedProperties)) {
    let keyCheck = new RegExp(KeyOfPattern(schema)), check2 = Object.getOwnPropertyNames(value).every((key) => keyCheck.test(key) || Visit5(schema.unevaluatedProperties, references, value[key]));
    return check1 && check2;
  } else
    return check1;
}
function FromIterator4(schema, references, value) {
  return IsIterator2(value);
}
function FromLiteral3(schema, references, value) {
  return value === schema.const;
}
function FromNever2(schema, references, value) {
  return !1;
}
function FromNot2(schema, references, value) {
  return !Visit5(schema.not, references, value);
}
function FromNull2(schema, references, value) {
  return IsNull2(value);
}
function FromNumber2(schema, references, value) {
  if (!TypeSystemPolicy.IsNumberLike(value))
    return !1;
  if (IsDefined(schema.exclusiveMaximum) && !(value < schema.exclusiveMaximum))
    return !1;
  if (IsDefined(schema.exclusiveMinimum) && !(value > schema.exclusiveMinimum))
    return !1;
  if (IsDefined(schema.minimum) && !(value >= schema.minimum))
    return !1;
  if (IsDefined(schema.maximum) && !(value <= schema.maximum))
    return !1;
  if (IsDefined(schema.multipleOf) && value % schema.multipleOf !== 0)
    return !1;
  return !0;
}
function FromObject8(schema, references, value) {
  if (!TypeSystemPolicy.IsObjectLike(value))
    return !1;
  if (IsDefined(schema.minProperties) && !(Object.getOwnPropertyNames(value).length >= schema.minProperties))
    return !1;
  if (IsDefined(schema.maxProperties) && !(Object.getOwnPropertyNames(value).length <= schema.maxProperties))
    return !1;
  let knownKeys = Object.getOwnPropertyNames(schema.properties);
  for (let knownKey of knownKeys) {
    let property = schema.properties[knownKey];
    if (schema.required && schema.required.includes(knownKey)) {
      if (!Visit5(property, references, value[knownKey]))
        return !1;
      if ((ExtendsUndefinedCheck(property) || IsAnyOrUnknown(property)) && !(knownKey in value))
        return !1;
    } else if (TypeSystemPolicy.IsExactOptionalProperty(value, knownKey) && !Visit5(property, references, value[knownKey]))
      return !1;
  }
  if (schema.additionalProperties === !1) {
    let valueKeys = Object.getOwnPropertyNames(value);
    if (schema.required && schema.required.length === knownKeys.length && valueKeys.length === knownKeys.length)
      return !0;
    else
      return valueKeys.every((valueKey) => knownKeys.includes(valueKey));
  } else if (typeof schema.additionalProperties === "object")
    return Object.getOwnPropertyNames(value).every((key) => knownKeys.includes(key) || Visit5(schema.additionalProperties, references, value[key]));
  else
    return !0;
}
function FromPromise4(schema, references, value) {
  return IsPromise(value);
}
function FromRecord4(schema, references, value) {
  if (!TypeSystemPolicy.IsRecordLike(value))
    return !1;
  if (IsDefined(schema.minProperties) && !(Object.getOwnPropertyNames(value).length >= schema.minProperties))
    return !1;
  if (IsDefined(schema.maxProperties) && !(Object.getOwnPropertyNames(value).length <= schema.maxProperties))
    return !1;
  let [patternKey, patternSchema] = Object.entries(schema.patternProperties)[0], regex = new RegExp(patternKey), check1 = Object.entries(value).every(([key, value]) => regex.test(key) ? Visit5(patternSchema, references, value) : !0), check2 = typeof schema.additionalProperties === "object" ? Object.entries(value).every(([key, value]) => !regex.test(key) ? Visit5(schema.additionalProperties, references, value) : !0) : !0, check3 = schema.additionalProperties === !1 ? Object.getOwnPropertyNames(value).every((key) => regex.test(key)) : !0;
  return check1 && check2 && check3;
}
function FromRef5(schema, references, value) {
  return Visit5(Deref(schema, references), references, value);
}
function FromRegExp2(schema, references, value) {
  let regex = new RegExp(schema.source, schema.flags);
  if (IsDefined(schema.minLength)) {
    if (!(value.length >= schema.minLength))
      return !1;
  }
  if (IsDefined(schema.maxLength)) {
    if (!(value.length <= schema.maxLength))
      return !1;
  }
  return regex.test(value);
}
function FromString2(schema, references, value) {
  if (!IsString2(value))
    return !1;
  if (IsDefined(schema.minLength)) {
    if (!(value.length >= schema.minLength))
      return !1;
  }
  if (IsDefined(schema.maxLength)) {
    if (!(value.length <= schema.maxLength))
      return !1;
  }
  if (IsDefined(schema.pattern)) {
    if (!new RegExp(schema.pattern).test(value))
      return !1;
  }
  if (IsDefined(schema.format)) {
    if (!Has(schema.format))
      return !1;
    return Get(schema.format)(value);
  }
  return !0;
}
function FromSymbol2(schema, references, value) {
  return IsSymbol2(value);
}
function FromTemplateLiteral4(schema, references, value) {
  return IsString2(value) && new RegExp(schema.pattern).test(value);
}
function FromThis(schema, references, value) {
  return Visit5(Deref(schema, references), references, value);
}
function FromTuple6(schema, references, value) {
  if (!IsArray2(value))
    return !1;
  if (schema.items === void 0 && value.length !== 0)
    return !1;
  if (value.length !== schema.maxItems)
    return !1;
  if (!schema.items)
    return !0;
  for (let i = 0;i < schema.items.length; i++)
    if (!Visit5(schema.items[i], references, value[i]))
      return !1;
  return !0;
}
function FromUndefined2(schema, references, value) {
  return IsUndefined2(value);
}
function FromUnion11(schema, references, value) {
  return schema.anyOf.some((inner) => Visit5(inner, references, value));
}
function FromUint8Array2(schema, references, value) {
  if (!IsUint8Array2(value))
    return !1;
  if (IsDefined(schema.maxByteLength) && !(value.length <= schema.maxByteLength))
    return !1;
  if (IsDefined(schema.minByteLength) && !(value.length >= schema.minByteLength))
    return !1;
  return !0;
}
function FromUnknown2(schema, references, value) {
  return !0;
}
function FromVoid2(schema, references, value) {
  return TypeSystemPolicy.IsVoidLike(value);
}
function FromKind(schema, references, value) {
  if (!Has2(schema[Kind]))
    return !1;
  return Get2(schema[Kind])(schema, value);
}
function Visit5(schema, references, value) {
  let references_ = IsDefined(schema.$id) ? Pushref(schema, references) : references, schema_ = schema;
  switch (schema_[Kind]) {
    case "Any":
      return FromAny2(schema_, references_, value);
    case "Argument":
      return FromArgument2(schema_, references_, value);
    case "Array":
      return FromArray7(schema_, references_, value);
    case "AsyncIterator":
      return FromAsyncIterator4(schema_, references_, value);
    case "BigInt":
      return FromBigInt2(schema_, references_, value);
    case "Boolean":
      return FromBoolean2(schema_, references_, value);
    case "Constructor":
      return FromConstructor4(schema_, references_, value);
    case "Date":
      return FromDate2(schema_, references_, value);
    case "Function":
      return FromFunction4(schema_, references_, value);
    case "Import":
      return FromImport(schema_, references_, value);
    case "Integer":
      return FromInteger2(schema_, references_, value);
    case "Intersect":
      return FromIntersect9(schema_, references_, value);
    case "Iterator":
      return FromIterator4(schema_, references_, value);
    case "Literal":
      return FromLiteral3(schema_, references_, value);
    case "Never":
      return FromNever2(schema_, references_, value);
    case "Not":
      return FromNot2(schema_, references_, value);
    case "Null":
      return FromNull2(schema_, references_, value);
    case "Number":
      return FromNumber2(schema_, references_, value);
    case "Object":
      return FromObject8(schema_, references_, value);
    case "Promise":
      return FromPromise4(schema_, references_, value);
    case "Record":
      return FromRecord4(schema_, references_, value);
    case "Ref":
      return FromRef5(schema_, references_, value);
    case "RegExp":
      return FromRegExp2(schema_, references_, value);
    case "String":
      return FromString2(schema_, references_, value);
    case "Symbol":
      return FromSymbol2(schema_, references_, value);
    case "TemplateLiteral":
      return FromTemplateLiteral4(schema_, references_, value);
    case "This":
      return FromThis(schema_, references_, value);
    case "Tuple":
      return FromTuple6(schema_, references_, value);
    case "Undefined":
      return FromUndefined2(schema_, references_, value);
    case "Union":
      return FromUnion11(schema_, references_, value);
    case "Uint8Array":
      return FromUint8Array2(schema_, references_, value);
    case "Unknown":
      return FromUnknown2(schema_, references_, value);
    case "Void":
      return FromVoid2(schema_, references_, value);
    default:
      if (!Has2(schema_[Kind]))
        throw new ValueCheckUnknownTypeError(schema_);
      return FromKind(schema_, references_, value);
  }
}
function Check(...args) {
  return args.length === 3 ? Visit5(args[0], args[1], args[2]) : Visit5(args[0], [], args[1]);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/errors/errors.mjs
var ValueErrorType;
(function(ValueErrorType) {
  ValueErrorType[ValueErrorType.ArrayContains = 0] = "ArrayContains", ValueErrorType[ValueErrorType.ArrayMaxContains = 1] = "ArrayMaxContains", ValueErrorType[ValueErrorType.ArrayMaxItems = 2] = "ArrayMaxItems", ValueErrorType[ValueErrorType.ArrayMinContains = 3] = "ArrayMinContains", ValueErrorType[ValueErrorType.ArrayMinItems = 4] = "ArrayMinItems", ValueErrorType[ValueErrorType.ArrayUniqueItems = 5] = "ArrayUniqueItems", ValueErrorType[ValueErrorType.Array = 6] = "Array", ValueErrorType[ValueErrorType.AsyncIterator = 7] = "AsyncIterator", ValueErrorType[ValueErrorType.BigIntExclusiveMaximum = 8] = "BigIntExclusiveMaximum", ValueErrorType[ValueErrorType.BigIntExclusiveMinimum = 9] = "BigIntExclusiveMinimum", ValueErrorType[ValueErrorType.BigIntMaximum = 10] = "BigIntMaximum", ValueErrorType[ValueErrorType.BigIntMinimum = 11] = "BigIntMinimum", ValueErrorType[ValueErrorType.BigIntMultipleOf = 12] = "BigIntMultipleOf", ValueErrorType[ValueErrorType.BigInt = 13] = "BigInt", ValueErrorType[ValueErrorType.Boolean = 14] = "Boolean", ValueErrorType[ValueErrorType.DateExclusiveMaximumTimestamp = 15] = "DateExclusiveMaximumTimestamp", ValueErrorType[ValueErrorType.DateExclusiveMinimumTimestamp = 16] = "DateExclusiveMinimumTimestamp", ValueErrorType[ValueErrorType.DateMaximumTimestamp = 17] = "DateMaximumTimestamp", ValueErrorType[ValueErrorType.DateMinimumTimestamp = 18] = "DateMinimumTimestamp", ValueErrorType[ValueErrorType.DateMultipleOfTimestamp = 19] = "DateMultipleOfTimestamp", ValueErrorType[ValueErrorType.Date = 20] = "Date", ValueErrorType[ValueErrorType.Function = 21] = "Function", ValueErrorType[ValueErrorType.IntegerExclusiveMaximum = 22] = "IntegerExclusiveMaximum", ValueErrorType[ValueErrorType.IntegerExclusiveMinimum = 23] = "IntegerExclusiveMinimum", ValueErrorType[ValueErrorType.IntegerMaximum = 24] = "IntegerMaximum", ValueErrorType[ValueErrorType.IntegerMinimum = 25] = "IntegerMinimum", ValueErrorType[ValueErrorType.IntegerMultipleOf = 26] = "IntegerMultipleOf", ValueErrorType[ValueErrorType.Integer = 27] = "Integer", ValueErrorType[ValueErrorType.IntersectUnevaluatedProperties = 28] = "IntersectUnevaluatedProperties", ValueErrorType[ValueErrorType.Intersect = 29] = "Intersect", ValueErrorType[ValueErrorType.Iterator = 30] = "Iterator", ValueErrorType[ValueErrorType.Kind = 31] = "Kind", ValueErrorType[ValueErrorType.Literal = 32] = "Literal", ValueErrorType[ValueErrorType.Never = 33] = "Never", ValueErrorType[ValueErrorType.Not = 34] = "Not", ValueErrorType[ValueErrorType.Null = 35] = "Null", ValueErrorType[ValueErrorType.NumberExclusiveMaximum = 36] = "NumberExclusiveMaximum", ValueErrorType[ValueErrorType.NumberExclusiveMinimum = 37] = "NumberExclusiveMinimum", ValueErrorType[ValueErrorType.NumberMaximum = 38] = "NumberMaximum", ValueErrorType[ValueErrorType.NumberMinimum = 39] = "NumberMinimum", ValueErrorType[ValueErrorType.NumberMultipleOf = 40] = "NumberMultipleOf", ValueErrorType[ValueErrorType.Number = 41] = "Number", ValueErrorType[ValueErrorType.ObjectAdditionalProperties = 42] = "ObjectAdditionalProperties", ValueErrorType[ValueErrorType.ObjectMaxProperties = 43] = "ObjectMaxProperties", ValueErrorType[ValueErrorType.ObjectMinProperties = 44] = "ObjectMinProperties", ValueErrorType[ValueErrorType.ObjectRequiredProperty = 45] = "ObjectRequiredProperty", ValueErrorType[ValueErrorType.Object = 46] = "Object", ValueErrorType[ValueErrorType.Promise = 47] = "Promise", ValueErrorType[ValueErrorType.RegExp = 48] = "RegExp", ValueErrorType[ValueErrorType.StringFormatUnknown = 49] = "StringFormatUnknown", ValueErrorType[ValueErrorType.StringFormat = 50] = "StringFormat", ValueErrorType[ValueErrorType.StringMaxLength = 51] = "StringMaxLength", ValueErrorType[ValueErrorType.StringMinLength = 52] = "StringMinLength", ValueErrorType[ValueErrorType.StringPattern = 53] = "StringPattern", ValueErrorType[ValueErrorType.String = 54] = "String", ValueErrorType[ValueErrorType.Symbol = 55] = "Symbol", ValueErrorType[ValueErrorType.TupleLength = 56] = "TupleLength", ValueErrorType[ValueErrorType.Tuple = 57] = "Tuple", ValueErrorType[ValueErrorType.Uint8ArrayMaxByteLength = 58] = "Uint8ArrayMaxByteLength", ValueErrorType[ValueErrorType.Uint8ArrayMinByteLength = 59] = "Uint8ArrayMinByteLength", ValueErrorType[ValueErrorType.Uint8Array = 60] = "Uint8Array", ValueErrorType[ValueErrorType.Undefined = 61] = "Undefined", ValueErrorType[ValueErrorType.Union = 62] = "Union", ValueErrorType[ValueErrorType.Void = 63] = "Void";
})(ValueErrorType || (ValueErrorType = {}));

class ValueErrorsUnknownTypeError extends TypeBoxError {
  constructor(schema) {
    super("Unknown type");
    this.schema = schema;
  }
}
function EscapeKey(key) {
  return key.replace(/~/g, "~0").replace(/\//g, "~1");
}
function IsDefined2(value) {
  return value !== void 0;
}

class ValueErrorIterator {
  constructor(iterator) {
    this.iterator = iterator;
  }
  [Symbol.iterator]() {
    return this.iterator;
  }
  First() {
    let next = this.iterator.next();
    return next.done ? void 0 : next.value;
  }
}
function Create(errorType, schema, path, value, errors = []) {
  return {
    type: errorType,
    schema,
    path,
    value,
    message: GetErrorFunction()({ errorType, path, schema, value, errors }),
    errors
  };
}
function* FromAny3(schema, references, path, value) {}
function* FromArgument3(schema, references, path, value) {}
function* FromArray8(schema, references, path, value) {
  if (!IsArray2(value))
    return yield Create(ValueErrorType.Array, schema, path, value);
  if (IsDefined2(schema.minItems) && !(value.length >= schema.minItems))
    yield Create(ValueErrorType.ArrayMinItems, schema, path, value);
  if (IsDefined2(schema.maxItems) && !(value.length <= schema.maxItems))
    yield Create(ValueErrorType.ArrayMaxItems, schema, path, value);
  for (let i = 0;i < value.length; i++)
    yield* Visit6(schema.items, references, `${path}/${i}`, value[i]);
  if (schema.uniqueItems === !0 && !function() {
    let set2 = /* @__PURE__ */ new Set;
    for (let element of value) {
      let hashed = Hash(element);
      if (set2.has(hashed))
        return !1;
      else
        set2.add(hashed);
    }
    return !0;
  }())
    yield Create(ValueErrorType.ArrayUniqueItems, schema, path, value);
  if (!(IsDefined2(schema.contains) || IsDefined2(schema.minContains) || IsDefined2(schema.maxContains)))
    return;
  let containsSchema = IsDefined2(schema.contains) ? schema.contains : Never(), containsCount = value.reduce((acc, value, index) => Visit6(containsSchema, references, `${path}${index}`, value).next().done === !0 ? acc + 1 : acc, 0);
  if (containsCount === 0)
    yield Create(ValueErrorType.ArrayContains, schema, path, value);
  if (IsNumber2(schema.minContains) && containsCount < schema.minContains)
    yield Create(ValueErrorType.ArrayMinContains, schema, path, value);
  if (IsNumber2(schema.maxContains) && containsCount > schema.maxContains)
    yield Create(ValueErrorType.ArrayMaxContains, schema, path, value);
}
function* FromAsyncIterator5(schema, references, path, value) {
  if (!IsAsyncIterator2(value))
    yield Create(ValueErrorType.AsyncIterator, schema, path, value);
}
function* FromBigInt3(schema, references, path, value) {
  if (!IsBigInt2(value))
    return yield Create(ValueErrorType.BigInt, schema, path, value);
  if (IsDefined2(schema.exclusiveMaximum) && !(value < schema.exclusiveMaximum))
    yield Create(ValueErrorType.BigIntExclusiveMaximum, schema, path, value);
  if (IsDefined2(schema.exclusiveMinimum) && !(value > schema.exclusiveMinimum))
    yield Create(ValueErrorType.BigIntExclusiveMinimum, schema, path, value);
  if (IsDefined2(schema.maximum) && !(value <= schema.maximum))
    yield Create(ValueErrorType.BigIntMaximum, schema, path, value);
  if (IsDefined2(schema.minimum) && !(value >= schema.minimum))
    yield Create(ValueErrorType.BigIntMinimum, schema, path, value);
  if (IsDefined2(schema.multipleOf) && value % schema.multipleOf !== BigInt(0))
    yield Create(ValueErrorType.BigIntMultipleOf, schema, path, value);
}
function* FromBoolean3(schema, references, path, value) {
  if (!IsBoolean2(value))
    yield Create(ValueErrorType.Boolean, schema, path, value);
}
function* FromConstructor5(schema, references, path, value) {
  yield* Visit6(schema.returns, references, path, value.prototype);
}
function* FromDate3(schema, references, path, value) {
  if (!IsDate2(value))
    return yield Create(ValueErrorType.Date, schema, path, value);
  if (IsDefined2(schema.exclusiveMaximumTimestamp) && !(value.getTime() < schema.exclusiveMaximumTimestamp))
    yield Create(ValueErrorType.DateExclusiveMaximumTimestamp, schema, path, value);
  if (IsDefined2(schema.exclusiveMinimumTimestamp) && !(value.getTime() > schema.exclusiveMinimumTimestamp))
    yield Create(ValueErrorType.DateExclusiveMinimumTimestamp, schema, path, value);
  if (IsDefined2(schema.maximumTimestamp) && !(value.getTime() <= schema.maximumTimestamp))
    yield Create(ValueErrorType.DateMaximumTimestamp, schema, path, value);
  if (IsDefined2(schema.minimumTimestamp) && !(value.getTime() >= schema.minimumTimestamp))
    yield Create(ValueErrorType.DateMinimumTimestamp, schema, path, value);
  if (IsDefined2(schema.multipleOfTimestamp) && value.getTime() % schema.multipleOfTimestamp !== 0)
    yield Create(ValueErrorType.DateMultipleOfTimestamp, schema, path, value);
}
function* FromFunction5(schema, references, path, value) {
  if (!IsFunction2(value))
    yield Create(ValueErrorType.Function, schema, path, value);
}
function* FromImport2(schema, references, path, value) {
  let definitions = globalThis.Object.values(schema.$defs), target = schema.$defs[schema.$ref];
  yield* Visit6(target, [...references, ...definitions], path, value);
}
function* FromInteger3(schema, references, path, value) {
  if (!IsInteger(value))
    return yield Create(ValueErrorType.Integer, schema, path, value);
  if (IsDefined2(schema.exclusiveMaximum) && !(value < schema.exclusiveMaximum))
    yield Create(ValueErrorType.IntegerExclusiveMaximum, schema, path, value);
  if (IsDefined2(schema.exclusiveMinimum) && !(value > schema.exclusiveMinimum))
    yield Create(ValueErrorType.IntegerExclusiveMinimum, schema, path, value);
  if (IsDefined2(schema.maximum) && !(value <= schema.maximum))
    yield Create(ValueErrorType.IntegerMaximum, schema, path, value);
  if (IsDefined2(schema.minimum) && !(value >= schema.minimum))
    yield Create(ValueErrorType.IntegerMinimum, schema, path, value);
  if (IsDefined2(schema.multipleOf) && value % schema.multipleOf !== 0)
    yield Create(ValueErrorType.IntegerMultipleOf, schema, path, value);
}
function* FromIntersect10(schema, references, path, value) {
  let hasError = !1;
  for (let inner of schema.allOf)
    for (let error of Visit6(inner, references, path, value))
      hasError = !0, yield error;
  if (hasError)
    return yield Create(ValueErrorType.Intersect, schema, path, value);
  if (schema.unevaluatedProperties === !1) {
    let keyCheck = new RegExp(KeyOfPattern(schema));
    for (let valueKey of Object.getOwnPropertyNames(value))
      if (!keyCheck.test(valueKey))
        yield Create(ValueErrorType.IntersectUnevaluatedProperties, schema, `${path}/${valueKey}`, value);
  }
  if (typeof schema.unevaluatedProperties === "object") {
    let keyCheck = new RegExp(KeyOfPattern(schema));
    for (let valueKey of Object.getOwnPropertyNames(value))
      if (!keyCheck.test(valueKey)) {
        let next = Visit6(schema.unevaluatedProperties, references, `${path}/${valueKey}`, value[valueKey]).next();
        if (!next.done)
          yield next.value;
      }
  }
}
function* FromIterator5(schema, references, path, value) {
  if (!IsIterator2(value))
    yield Create(ValueErrorType.Iterator, schema, path, value);
}
function* FromLiteral4(schema, references, path, value) {
  if (value !== schema.const)
    yield Create(ValueErrorType.Literal, schema, path, value);
}
function* FromNever3(schema, references, path, value) {
  yield Create(ValueErrorType.Never, schema, path, value);
}
function* FromNot3(schema, references, path, value) {
  if (Visit6(schema.not, references, path, value).next().done === !0)
    yield Create(ValueErrorType.Not, schema, path, value);
}
function* FromNull3(schema, references, path, value) {
  if (!IsNull2(value))
    yield Create(ValueErrorType.Null, schema, path, value);
}
function* FromNumber3(schema, references, path, value) {
  if (!TypeSystemPolicy.IsNumberLike(value))
    return yield Create(ValueErrorType.Number, schema, path, value);
  if (IsDefined2(schema.exclusiveMaximum) && !(value < schema.exclusiveMaximum))
    yield Create(ValueErrorType.NumberExclusiveMaximum, schema, path, value);
  if (IsDefined2(schema.exclusiveMinimum) && !(value > schema.exclusiveMinimum))
    yield Create(ValueErrorType.NumberExclusiveMinimum, schema, path, value);
  if (IsDefined2(schema.maximum) && !(value <= schema.maximum))
    yield Create(ValueErrorType.NumberMaximum, schema, path, value);
  if (IsDefined2(schema.minimum) && !(value >= schema.minimum))
    yield Create(ValueErrorType.NumberMinimum, schema, path, value);
  if (IsDefined2(schema.multipleOf) && value % schema.multipleOf !== 0)
    yield Create(ValueErrorType.NumberMultipleOf, schema, path, value);
}
function* FromObject9(schema, references, path, value) {
  if (!TypeSystemPolicy.IsObjectLike(value))
    return yield Create(ValueErrorType.Object, schema, path, value);
  if (IsDefined2(schema.minProperties) && !(Object.getOwnPropertyNames(value).length >= schema.minProperties))
    yield Create(ValueErrorType.ObjectMinProperties, schema, path, value);
  if (IsDefined2(schema.maxProperties) && !(Object.getOwnPropertyNames(value).length <= schema.maxProperties))
    yield Create(ValueErrorType.ObjectMaxProperties, schema, path, value);
  let requiredKeys = Array.isArray(schema.required) ? schema.required : [], knownKeys = Object.getOwnPropertyNames(schema.properties), unknownKeys = Object.getOwnPropertyNames(value);
  for (let requiredKey of requiredKeys) {
    if (unknownKeys.includes(requiredKey))
      continue;
    yield Create(ValueErrorType.ObjectRequiredProperty, schema.properties[requiredKey], `${path}/${EscapeKey(requiredKey)}`, void 0);
  }
  if (schema.additionalProperties === !1) {
    for (let valueKey of unknownKeys)
      if (!knownKeys.includes(valueKey))
        yield Create(ValueErrorType.ObjectAdditionalProperties, schema, `${path}/${EscapeKey(valueKey)}`, value[valueKey]);
  }
  if (typeof schema.additionalProperties === "object")
    for (let valueKey of unknownKeys) {
      if (knownKeys.includes(valueKey))
        continue;
      yield* Visit6(schema.additionalProperties, references, `${path}/${EscapeKey(valueKey)}`, value[valueKey]);
    }
  for (let knownKey of knownKeys) {
    let property = schema.properties[knownKey];
    if (schema.required && schema.required.includes(knownKey)) {
      if (yield* Visit6(property, references, `${path}/${EscapeKey(knownKey)}`, value[knownKey]), ExtendsUndefinedCheck(schema) && !(knownKey in value))
        yield Create(ValueErrorType.ObjectRequiredProperty, property, `${path}/${EscapeKey(knownKey)}`, void 0);
    } else if (TypeSystemPolicy.IsExactOptionalProperty(value, knownKey))
      yield* Visit6(property, references, `${path}/${EscapeKey(knownKey)}`, value[knownKey]);
  }
}
function* FromPromise5(schema, references, path, value) {
  if (!IsPromise(value))
    yield Create(ValueErrorType.Promise, schema, path, value);
}
function* FromRecord5(schema, references, path, value) {
  if (!TypeSystemPolicy.IsRecordLike(value))
    return yield Create(ValueErrorType.Object, schema, path, value);
  if (IsDefined2(schema.minProperties) && !(Object.getOwnPropertyNames(value).length >= schema.minProperties))
    yield Create(ValueErrorType.ObjectMinProperties, schema, path, value);
  if (IsDefined2(schema.maxProperties) && !(Object.getOwnPropertyNames(value).length <= schema.maxProperties))
    yield Create(ValueErrorType.ObjectMaxProperties, schema, path, value);
  let [patternKey, patternSchema] = Object.entries(schema.patternProperties)[0], regex = new RegExp(patternKey);
  for (let [propertyKey, propertyValue] of Object.entries(value))
    if (regex.test(propertyKey))
      yield* Visit6(patternSchema, references, `${path}/${EscapeKey(propertyKey)}`, propertyValue);
  if (typeof schema.additionalProperties === "object") {
    for (let [propertyKey, propertyValue] of Object.entries(value))
      if (!regex.test(propertyKey))
        yield* Visit6(schema.additionalProperties, references, `${path}/${EscapeKey(propertyKey)}`, propertyValue);
  }
  if (schema.additionalProperties === !1)
    for (let [propertyKey, propertyValue] of Object.entries(value)) {
      if (regex.test(propertyKey))
        continue;
      return yield Create(ValueErrorType.ObjectAdditionalProperties, schema, `${path}/${EscapeKey(propertyKey)}`, propertyValue);
    }
}
function* FromRef6(schema, references, path, value) {
  yield* Visit6(Deref(schema, references), references, path, value);
}
function* FromRegExp3(schema, references, path, value) {
  if (!IsString2(value))
    return yield Create(ValueErrorType.String, schema, path, value);
  if (IsDefined2(schema.minLength) && !(value.length >= schema.minLength))
    yield Create(ValueErrorType.StringMinLength, schema, path, value);
  if (IsDefined2(schema.maxLength) && !(value.length <= schema.maxLength))
    yield Create(ValueErrorType.StringMaxLength, schema, path, value);
  if (!new RegExp(schema.source, schema.flags).test(value))
    return yield Create(ValueErrorType.RegExp, schema, path, value);
}
function* FromString3(schema, references, path, value) {
  if (!IsString2(value))
    return yield Create(ValueErrorType.String, schema, path, value);
  if (IsDefined2(schema.minLength) && !(value.length >= schema.minLength))
    yield Create(ValueErrorType.StringMinLength, schema, path, value);
  if (IsDefined2(schema.maxLength) && !(value.length <= schema.maxLength))
    yield Create(ValueErrorType.StringMaxLength, schema, path, value);
  if (IsString2(schema.pattern)) {
    if (!new RegExp(schema.pattern).test(value))
      yield Create(ValueErrorType.StringPattern, schema, path, value);
  }
  if (IsString2(schema.format)) {
    if (!Has(schema.format))
      yield Create(ValueErrorType.StringFormatUnknown, schema, path, value);
    else if (!Get(schema.format)(value))
      yield Create(ValueErrorType.StringFormat, schema, path, value);
  }
}
function* FromSymbol3(schema, references, path, value) {
  if (!IsSymbol2(value))
    yield Create(ValueErrorType.Symbol, schema, path, value);
}
function* FromTemplateLiteral5(schema, references, path, value) {
  if (!IsString2(value))
    return yield Create(ValueErrorType.String, schema, path, value);
  if (!new RegExp(schema.pattern).test(value))
    yield Create(ValueErrorType.StringPattern, schema, path, value);
}
function* FromThis2(schema, references, path, value) {
  yield* Visit6(Deref(schema, references), references, path, value);
}
function* FromTuple7(schema, references, path, value) {
  if (!IsArray2(value))
    return yield Create(ValueErrorType.Tuple, schema, path, value);
  if (schema.items === void 0 && value.length !== 0)
    return yield Create(ValueErrorType.TupleLength, schema, path, value);
  if (value.length !== schema.maxItems)
    return yield Create(ValueErrorType.TupleLength, schema, path, value);
  if (!schema.items)
    return;
  for (let i = 0;i < schema.items.length; i++)
    yield* Visit6(schema.items[i], references, `${path}/${i}`, value[i]);
}
function* FromUndefined3(schema, references, path, value) {
  if (!IsUndefined2(value))
    yield Create(ValueErrorType.Undefined, schema, path, value);
}
function* FromUnion12(schema, references, path, value) {
  if (Check(schema, references, value))
    return;
  let errors = schema.anyOf.map((variant) => new ValueErrorIterator(Visit6(variant, references, path, value)));
  yield Create(ValueErrorType.Union, schema, path, value, errors);
}
function* FromUint8Array3(schema, references, path, value) {
  if (!IsUint8Array2(value))
    return yield Create(ValueErrorType.Uint8Array, schema, path, value);
  if (IsDefined2(schema.maxByteLength) && !(value.length <= schema.maxByteLength))
    yield Create(ValueErrorType.Uint8ArrayMaxByteLength, schema, path, value);
  if (IsDefined2(schema.minByteLength) && !(value.length >= schema.minByteLength))
    yield Create(ValueErrorType.Uint8ArrayMinByteLength, schema, path, value);
}
function* FromUnknown3(schema, references, path, value) {}
function* FromVoid3(schema, references, path, value) {
  if (!TypeSystemPolicy.IsVoidLike(value))
    yield Create(ValueErrorType.Void, schema, path, value);
}
function* FromKind2(schema, references, path, value) {
  if (!Get2(schema[Kind])(schema, value))
    yield Create(ValueErrorType.Kind, schema, path, value);
}
function* Visit6(schema, references, path, value) {
  let references_ = IsDefined2(schema.$id) ? [...references, schema] : references, schema_ = schema;
  switch (schema_[Kind]) {
    case "Any":
      return yield* FromAny3(schema_, references_, path, value);
    case "Argument":
      return yield* FromArgument3(schema_, references_, path, value);
    case "Array":
      return yield* FromArray8(schema_, references_, path, value);
    case "AsyncIterator":
      return yield* FromAsyncIterator5(schema_, references_, path, value);
    case "BigInt":
      return yield* FromBigInt3(schema_, references_, path, value);
    case "Boolean":
      return yield* FromBoolean3(schema_, references_, path, value);
    case "Constructor":
      return yield* FromConstructor5(schema_, references_, path, value);
    case "Date":
      return yield* FromDate3(schema_, references_, path, value);
    case "Function":
      return yield* FromFunction5(schema_, references_, path, value);
    case "Import":
      return yield* FromImport2(schema_, references_, path, value);
    case "Integer":
      return yield* FromInteger3(schema_, references_, path, value);
    case "Intersect":
      return yield* FromIntersect10(schema_, references_, path, value);
    case "Iterator":
      return yield* FromIterator5(schema_, references_, path, value);
    case "Literal":
      return yield* FromLiteral4(schema_, references_, path, value);
    case "Never":
      return yield* FromNever3(schema_, references_, path, value);
    case "Not":
      return yield* FromNot3(schema_, references_, path, value);
    case "Null":
      return yield* FromNull3(schema_, references_, path, value);
    case "Number":
      return yield* FromNumber3(schema_, references_, path, value);
    case "Object":
      return yield* FromObject9(schema_, references_, path, value);
    case "Promise":
      return yield* FromPromise5(schema_, references_, path, value);
    case "Record":
      return yield* FromRecord5(schema_, references_, path, value);
    case "Ref":
      return yield* FromRef6(schema_, references_, path, value);
    case "RegExp":
      return yield* FromRegExp3(schema_, references_, path, value);
    case "String":
      return yield* FromString3(schema_, references_, path, value);
    case "Symbol":
      return yield* FromSymbol3(schema_, references_, path, value);
    case "TemplateLiteral":
      return yield* FromTemplateLiteral5(schema_, references_, path, value);
    case "This":
      return yield* FromThis2(schema_, references_, path, value);
    case "Tuple":
      return yield* FromTuple7(schema_, references_, path, value);
    case "Undefined":
      return yield* FromUndefined3(schema_, references_, path, value);
    case "Union":
      return yield* FromUnion12(schema_, references_, path, value);
    case "Uint8Array":
      return yield* FromUint8Array3(schema_, references_, path, value);
    case "Unknown":
      return yield* FromUnknown3(schema_, references_, path, value);
    case "Void":
      return yield* FromVoid3(schema_, references_, path, value);
    default:
      if (!Has2(schema_[Kind]))
        throw new ValueErrorsUnknownTypeError(schema);
      return yield* FromKind2(schema_, references_, path, value);
  }
}
function Errors(...args) {
  let iterator = args.length === 3 ? Visit6(args[0], args[1], "", args[2]) : Visit6(args[0], [], "", args[1]);
  return new ValueErrorIterator(iterator);
}
// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/value/clone/clone.mjs
function FromObject10(value) {
  let Acc = {};
  for (let key of Object.getOwnPropertyNames(value))
    Acc[key] = Clone2(value[key]);
  for (let key of Object.getOwnPropertySymbols(value))
    Acc[key] = Clone2(value[key]);
  return Acc;
}
function FromArray9(value) {
  return value.map((element) => Clone2(element));
}
function FromTypedArray(value) {
  return value.slice();
}
function FromMap(value) {
  return new Map(Clone2([...value.entries()]));
}
function FromSet(value) {
  return new Set(Clone2([...value.entries()]));
}
function FromDate4(value) {
  return new Date(value.toISOString());
}
function FromValue2(value) {
  return value;
}
function Clone2(value) {
  if (IsArray2(value))
    return FromArray9(value);
  if (IsDate2(value))
    return FromDate4(value);
  if (IsTypedArray(value))
    return FromTypedArray(value);
  if (IsMap(value))
    return FromMap(value);
  if (IsSet(value))
    return FromSet(value);
  if (IsObject2(value))
    return FromObject10(value);
  if (IsValueType(value))
    return FromValue2(value);
  throw Error("ValueClone: Unable to clone value");
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/value/create/create.mjs
class ValueCreateError extends TypeBoxError {
  constructor(schema, message) {
    super(message);
    this.schema = schema;
  }
}
function FromDefault(value) {
  return IsFunction2(value) ? value() : Clone2(value);
}
function FromAny4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return {};
}
function FromArgument4(schema, references) {
  return {};
}
function FromArray10(schema, references) {
  if (schema.uniqueItems === !0 && !HasPropertyKey(schema, "default"))
    throw new ValueCreateError(schema, "Array with the uniqueItems constraint requires a default value");
  else if ("contains" in schema && !HasPropertyKey(schema, "default"))
    throw new ValueCreateError(schema, "Array with the contains constraint requires a default value");
  else if ("default" in schema)
    return FromDefault(schema.default);
  else if (schema.minItems !== void 0)
    return Array.from({ length: schema.minItems }).map((item) => Visit7(schema.items, references));
  else
    return [];
}
function FromAsyncIterator6(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return async function* () {}();
}
function FromBigInt4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return BigInt(0);
}
function FromBoolean4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return !1;
}
function FromConstructor6(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else {
    let value = Visit7(schema.returns, references);
    if (typeof value === "object" && !Array.isArray(value))
      return class {
        constructor() {
          for (let [key, val] of Object.entries(value)) {
            let self = this;
            self[key] = val;
          }
        }
      };
    else
      return class {
      };
  }
}
function FromDate5(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else if (schema.minimumTimestamp !== void 0)
    return new Date(schema.minimumTimestamp);
  else
    return /* @__PURE__ */ new Date;
}
function FromFunction6(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return () => Visit7(schema.returns, references);
}
function FromImport3(schema, references) {
  let definitions = globalThis.Object.values(schema.$defs), target = schema.$defs[schema.$ref];
  return Visit7(target, [...references, ...definitions]);
}
function FromInteger4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else if (schema.minimum !== void 0)
    return schema.minimum;
  else
    return 0;
}
function FromIntersect11(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else {
    let value = schema.allOf.reduce((acc, schema) => {
      let next = Visit7(schema, references);
      return typeof next === "object" ? { ...acc, ...next } : next;
    }, {});
    if (!Check(schema, references, value))
      throw new ValueCreateError(schema, "Intersect produced invalid value. Consider using a default value.");
    return value;
  }
}
function FromIterator6(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return function* () {}();
}
function FromLiteral5(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return schema.const;
}
function FromNever4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    throw new ValueCreateError(schema, "Never types cannot be created. Consider using a default value.");
}
function FromNot4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    throw new ValueCreateError(schema, "Not types must have a default value");
}
function FromNull4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return null;
}
function FromNumber4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else if (schema.minimum !== void 0)
    return schema.minimum;
  else
    return 0;
}
function FromObject11(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else {
    let required = new Set(schema.required), Acc = {};
    for (let [key, subschema] of Object.entries(schema.properties)) {
      if (!required.has(key))
        continue;
      Acc[key] = Visit7(subschema, references);
    }
    return Acc;
  }
}
function FromPromise6(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return Promise.resolve(Visit7(schema.item, references));
}
function FromRecord6(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return {};
}
function FromRef7(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return Visit7(Deref(schema, references), references);
}
function FromRegExp4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    throw new ValueCreateError(schema, "RegExp types cannot be created. Consider using a default value.");
}
function FromString4(schema, references) {
  if (schema.pattern !== void 0)
    if (!HasPropertyKey(schema, "default"))
      throw new ValueCreateError(schema, "String types with patterns must specify a default value");
    else
      return FromDefault(schema.default);
  else if (schema.format !== void 0)
    if (!HasPropertyKey(schema, "default"))
      throw new ValueCreateError(schema, "String types with formats must specify a default value");
    else
      return FromDefault(schema.default);
  else if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else if (schema.minLength !== void 0)
    return Array.from({ length: schema.minLength }).map(() => " ").join("");
  else
    return "";
}
function FromSymbol4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else if ("value" in schema)
    return Symbol.for(schema.value);
  else
    return Symbol();
}
function FromTemplateLiteral6(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  if (!IsTemplateLiteralFinite(schema))
    throw new ValueCreateError(schema, "Can only create template literals that produce a finite variants. Consider using a default value.");
  return TemplateLiteralGenerate(schema)[0];
}
function FromThis3(schema, references) {
  if (recursiveDepth++ > recursiveMaxDepth)
    throw new ValueCreateError(schema, "Cannot create recursive type as it appears possibly infinite. Consider using a default.");
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return Visit7(Deref(schema, references), references);
}
function FromTuple8(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  if (schema.items === void 0)
    return [];
  else
    return Array.from({ length: schema.minItems }).map((_, index) => Visit7(schema.items[index], references));
}
function FromUndefined4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return;
}
function FromUnion13(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else if (schema.anyOf.length === 0)
    throw Error("ValueCreate.Union: Cannot create Union with zero variants");
  else
    return Visit7(schema.anyOf[0], references);
}
function FromUint8Array4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else if (schema.minByteLength !== void 0)
    return new Uint8Array(schema.minByteLength);
  else
    return new Uint8Array(0);
}
function FromUnknown4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return {};
}
function FromVoid4(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    return;
}
function FromKind3(schema, references) {
  if (HasPropertyKey(schema, "default"))
    return FromDefault(schema.default);
  else
    throw Error("User defined types must specify a default value");
}
function Visit7(schema, references) {
  let references_ = Pushref(schema, references), schema_ = schema;
  switch (schema_[Kind]) {
    case "Any":
      return FromAny4(schema_, references_);
    case "Argument":
      return FromArgument4(schema_, references_);
    case "Array":
      return FromArray10(schema_, references_);
    case "AsyncIterator":
      return FromAsyncIterator6(schema_, references_);
    case "BigInt":
      return FromBigInt4(schema_, references_);
    case "Boolean":
      return FromBoolean4(schema_, references_);
    case "Constructor":
      return FromConstructor6(schema_, references_);
    case "Date":
      return FromDate5(schema_, references_);
    case "Function":
      return FromFunction6(schema_, references_);
    case "Import":
      return FromImport3(schema_, references_);
    case "Integer":
      return FromInteger4(schema_, references_);
    case "Intersect":
      return FromIntersect11(schema_, references_);
    case "Iterator":
      return FromIterator6(schema_, references_);
    case "Literal":
      return FromLiteral5(schema_, references_);
    case "Never":
      return FromNever4(schema_, references_);
    case "Not":
      return FromNot4(schema_, references_);
    case "Null":
      return FromNull4(schema_, references_);
    case "Number":
      return FromNumber4(schema_, references_);
    case "Object":
      return FromObject11(schema_, references_);
    case "Promise":
      return FromPromise6(schema_, references_);
    case "Record":
      return FromRecord6(schema_, references_);
    case "Ref":
      return FromRef7(schema_, references_);
    case "RegExp":
      return FromRegExp4(schema_, references_);
    case "String":
      return FromString4(schema_, references_);
    case "Symbol":
      return FromSymbol4(schema_, references_);
    case "TemplateLiteral":
      return FromTemplateLiteral6(schema_, references_);
    case "This":
      return FromThis3(schema_, references_);
    case "Tuple":
      return FromTuple8(schema_, references_);
    case "Undefined":
      return FromUndefined4(schema_, references_);
    case "Union":
      return FromUnion13(schema_, references_);
    case "Uint8Array":
      return FromUint8Array4(schema_, references_);
    case "Unknown":
      return FromUnknown4(schema_, references_);
    case "Void":
      return FromVoid4(schema_, references_);
    default:
      if (!Has2(schema_[Kind]))
        throw new ValueCreateError(schema_, "Unknown type");
      return FromKind3(schema_, references_);
  }
}
var recursiveMaxDepth = 512, recursiveDepth = 0;
function Create2(...args) {
  return recursiveDepth = 0, args.length === 2 ? Visit7(args[0], args[1]) : Visit7(args[0], []);
}
// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/value/clean/clean.mjs
function IsCheckable(schema) {
  return IsKind(schema) && schema[Kind] !== "Unsafe";
}
function FromArray11(schema, references, value) {
  if (!IsArray2(value))
    return value;
  return value.map((value) => Visit8(schema.items, references, value));
}
function FromImport4(schema, references, value) {
  let definitions = globalThis.Object.values(schema.$defs), target = schema.$defs[schema.$ref];
  return Visit8(target, [...references, ...definitions], value);
}
function FromIntersect12(schema, references, value) {
  let unevaluatedProperties = schema.unevaluatedProperties, composite = schema.allOf.map((schema) => Visit8(schema, references, Clone2(value))).reduce((acc, value) => IsObject2(value) ? { ...acc, ...value } : value, {});
  if (!IsObject2(value) || !IsObject2(composite) || !IsKind(unevaluatedProperties))
    return composite;
  let knownkeys = KeyOfPropertyKeys(schema);
  for (let key of Object.getOwnPropertyNames(value)) {
    if (knownkeys.includes(key))
      continue;
    if (Check(unevaluatedProperties, references, value[key]))
      composite[key] = Visit8(unevaluatedProperties, references, value[key]);
  }
  return composite;
}
function FromObject12(schema, references, value) {
  if (!IsObject2(value) || IsArray2(value))
    return value;
  let additionalProperties = schema.additionalProperties;
  for (let key of Object.getOwnPropertyNames(value)) {
    if (HasPropertyKey(schema.properties, key)) {
      value[key] = Visit8(schema.properties[key], references, value[key]);
      continue;
    }
    if (IsKind(additionalProperties) && Check(additionalProperties, references, value[key])) {
      value[key] = Visit8(additionalProperties, references, value[key]);
      continue;
    }
    delete value[key];
  }
  return value;
}
function FromRecord7(schema, references, value) {
  if (!IsObject2(value))
    return value;
  let additionalProperties = schema.additionalProperties, propertyKeys = Object.getOwnPropertyNames(value), [propertyKey, propertySchema] = Object.entries(schema.patternProperties)[0], propertyKeyTest = new RegExp(propertyKey);
  for (let key of propertyKeys) {
    if (propertyKeyTest.test(key)) {
      value[key] = Visit8(propertySchema, references, value[key]);
      continue;
    }
    if (IsKind(additionalProperties) && Check(additionalProperties, references, value[key])) {
      value[key] = Visit8(additionalProperties, references, value[key]);
      continue;
    }
    delete value[key];
  }
  return value;
}
function FromRef8(schema, references, value) {
  return Visit8(Deref(schema, references), references, value);
}
function FromThis4(schema, references, value) {
  return Visit8(Deref(schema, references), references, value);
}
function FromTuple9(schema, references, value) {
  if (!IsArray2(value))
    return value;
  if (IsUndefined2(schema.items))
    return [];
  let length = Math.min(value.length, schema.items.length);
  for (let i = 0;i < length; i++)
    value[i] = Visit8(schema.items[i], references, value[i]);
  return value.length > length ? value.slice(0, length) : value;
}
function FromUnion14(schema, references, value) {
  for (let inner of schema.anyOf)
    if (IsCheckable(inner) && Check(inner, references, value))
      return Visit8(inner, references, value);
  return value;
}
function Visit8(schema, references, value) {
  let references_ = IsString2(schema.$id) ? Pushref(schema, references) : references, schema_ = schema;
  switch (schema_[Kind]) {
    case "Array":
      return FromArray11(schema_, references_, value);
    case "Import":
      return FromImport4(schema_, references_, value);
    case "Intersect":
      return FromIntersect12(schema_, references_, value);
    case "Object":
      return FromObject12(schema_, references_, value);
    case "Record":
      return FromRecord7(schema_, references_, value);
    case "Ref":
      return FromRef8(schema_, references_, value);
    case "This":
      return FromThis4(schema_, references_, value);
    case "Tuple":
      return FromTuple9(schema_, references_, value);
    case "Union":
      return FromUnion14(schema_, references_, value);
    default:
      return value;
  }
}
function Clean(...args) {
  return args.length === 3 ? Visit8(args[0], args[1], args[2]) : Visit8(args[0], [], args[1]);
}
// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/value/transform/decode.mjs
class TransformDecodeCheckError extends TypeBoxError {
  constructor(schema, value, error) {
    super("Unable to decode value as it does not match the expected schema");
    this.schema = schema, this.value = value, this.error = error;
  }
}

class TransformDecodeError extends TypeBoxError {
  constructor(schema, path, value, error) {
    super(error instanceof Error ? error.message : "Unknown error");
    this.schema = schema, this.path = path, this.value = value, this.error = error;
  }
}
function Default(schema, path, value) {
  try {
    return IsTransform(schema) ? schema[TransformKind].Decode(value) : value;
  } catch (error) {
    throw new TransformDecodeError(schema, path, value, error);
  }
}
function FromArray12(schema, references, path, value) {
  return IsArray2(value) ? Default(schema, path, value.map((value, index) => Visit9(schema.items, references, `${path}/${index}`, value))) : Default(schema, path, value);
}
function FromIntersect13(schema, references, path, value) {
  if (!IsObject2(value) || IsValueType(value))
    return Default(schema, path, value);
  let knownEntries = KeyOfPropertyEntries(schema), knownKeys = knownEntries.map((entry) => entry[0]), knownProperties = { ...value };
  for (let [knownKey, knownSchema] of knownEntries)
    if (knownKey in knownProperties)
      knownProperties[knownKey] = Visit9(knownSchema, references, `${path}/${knownKey}`, knownProperties[knownKey]);
  if (!IsTransform(schema.unevaluatedProperties))
    return Default(schema, path, knownProperties);
  let unknownKeys = Object.getOwnPropertyNames(knownProperties), unevaluatedProperties = schema.unevaluatedProperties, unknownProperties = { ...knownProperties };
  for (let key of unknownKeys)
    if (!knownKeys.includes(key))
      unknownProperties[key] = Default(unevaluatedProperties, `${path}/${key}`, unknownProperties[key]);
  return Default(schema, path, unknownProperties);
}
function FromImport5(schema, references, path, value) {
  let additional = globalThis.Object.values(schema.$defs), target = schema.$defs[schema.$ref], result = Visit9(target, [...references, ...additional], path, value);
  return Default(schema, path, result);
}
function FromNot5(schema, references, path, value) {
  return Default(schema, path, Visit9(schema.not, references, path, value));
}
function FromObject13(schema, references, path, value) {
  if (!IsObject2(value))
    return Default(schema, path, value);
  let knownKeys = KeyOfPropertyKeys(schema), knownProperties = { ...value };
  for (let key of knownKeys) {
    if (!HasPropertyKey(knownProperties, key))
      continue;
    if (IsUndefined2(knownProperties[key]) && (!IsUndefined3(schema.properties[key]) || TypeSystemPolicy.IsExactOptionalProperty(knownProperties, key)))
      continue;
    knownProperties[key] = Visit9(schema.properties[key], references, `${path}/${key}`, knownProperties[key]);
  }
  if (!IsSchema(schema.additionalProperties))
    return Default(schema, path, knownProperties);
  let unknownKeys = Object.getOwnPropertyNames(knownProperties), additionalProperties = schema.additionalProperties, unknownProperties = { ...knownProperties };
  for (let key of unknownKeys)
    if (!knownKeys.includes(key))
      unknownProperties[key] = Default(additionalProperties, `${path}/${key}`, unknownProperties[key]);
  return Default(schema, path, unknownProperties);
}
function FromRecord8(schema, references, path, value) {
  if (!IsObject2(value))
    return Default(schema, path, value);
  let pattern = Object.getOwnPropertyNames(schema.patternProperties)[0], knownKeys = new RegExp(pattern), knownProperties = { ...value };
  for (let key of Object.getOwnPropertyNames(value))
    if (knownKeys.test(key))
      knownProperties[key] = Visit9(schema.patternProperties[pattern], references, `${path}/${key}`, knownProperties[key]);
  if (!IsSchema(schema.additionalProperties))
    return Default(schema, path, knownProperties);
  let unknownKeys = Object.getOwnPropertyNames(knownProperties), additionalProperties = schema.additionalProperties, unknownProperties = { ...knownProperties };
  for (let key of unknownKeys)
    if (!knownKeys.test(key))
      unknownProperties[key] = Default(additionalProperties, `${path}/${key}`, unknownProperties[key]);
  return Default(schema, path, unknownProperties);
}
function FromRef9(schema, references, path, value) {
  let target = Deref(schema, references);
  return Default(schema, path, Visit9(target, references, path, value));
}
function FromThis5(schema, references, path, value) {
  let target = Deref(schema, references);
  return Default(schema, path, Visit9(target, references, path, value));
}
function FromTuple10(schema, references, path, value) {
  return IsArray2(value) && IsArray2(schema.items) ? Default(schema, path, schema.items.map((schema, index) => Visit9(schema, references, `${path}/${index}`, value[index]))) : Default(schema, path, value);
}
function FromUnion15(schema, references, path, value) {
  for (let subschema of schema.anyOf) {
    if (!Check(subschema, references, value))
      continue;
    let decoded = Visit9(subschema, references, path, value);
    return Default(schema, path, decoded);
  }
  return Default(schema, path, value);
}
function Visit9(schema, references, path, value) {
  let references_ = Pushref(schema, references), schema_ = schema;
  switch (schema[Kind]) {
    case "Array":
      return FromArray12(schema_, references_, path, value);
    case "Import":
      return FromImport5(schema_, references_, path, value);
    case "Intersect":
      return FromIntersect13(schema_, references_, path, value);
    case "Not":
      return FromNot5(schema_, references_, path, value);
    case "Object":
      return FromObject13(schema_, references_, path, value);
    case "Record":
      return FromRecord8(schema_, references_, path, value);
    case "Ref":
      return FromRef9(schema_, references_, path, value);
    case "Symbol":
      return Default(schema_, path, value);
    case "This":
      return FromThis5(schema_, references_, path, value);
    case "Tuple":
      return FromTuple10(schema_, references_, path, value);
    case "Union":
      return FromUnion15(schema_, references_, path, value);
    default:
      return Default(schema_, path, value);
  }
}
function TransformDecode(schema, references, value) {
  return Visit9(schema, references, "", value);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/value/transform/encode.mjs
class TransformEncodeCheckError extends TypeBoxError {
  constructor(schema, value, error) {
    super("The encoded value does not match the expected schema");
    this.schema = schema, this.value = value, this.error = error;
  }
}

class TransformEncodeError extends TypeBoxError {
  constructor(schema, path, value, error) {
    super(`${error instanceof Error ? error.message : "Unknown error"}`);
    this.schema = schema, this.path = path, this.value = value, this.error = error;
  }
}
function Default2(schema, path, value) {
  try {
    return IsTransform(schema) ? schema[TransformKind].Encode(value) : value;
  } catch (error) {
    throw new TransformEncodeError(schema, path, value, error);
  }
}
function FromArray13(schema, references, path, value) {
  let defaulted = Default2(schema, path, value);
  return IsArray2(defaulted) ? defaulted.map((value, index) => Visit10(schema.items, references, `${path}/${index}`, value)) : defaulted;
}
function FromImport6(schema, references, path, value) {
  let additional = globalThis.Object.values(schema.$defs), target = schema.$defs[schema.$ref], result = Default2(schema, path, value);
  return Visit10(target, [...references, ...additional], path, result);
}
function FromIntersect14(schema, references, path, value) {
  let defaulted = Default2(schema, path, value);
  if (!IsObject2(value) || IsValueType(value))
    return defaulted;
  let knownEntries = KeyOfPropertyEntries(schema), knownKeys = knownEntries.map((entry) => entry[0]), knownProperties = { ...defaulted };
  for (let [knownKey, knownSchema] of knownEntries)
    if (knownKey in knownProperties)
      knownProperties[knownKey] = Visit10(knownSchema, references, `${path}/${knownKey}`, knownProperties[knownKey]);
  if (!IsTransform(schema.unevaluatedProperties))
    return knownProperties;
  let unknownKeys = Object.getOwnPropertyNames(knownProperties), unevaluatedProperties = schema.unevaluatedProperties, properties = { ...knownProperties };
  for (let key of unknownKeys)
    if (!knownKeys.includes(key))
      properties[key] = Default2(unevaluatedProperties, `${path}/${key}`, properties[key]);
  return properties;
}
function FromNot6(schema, references, path, value) {
  return Default2(schema.not, path, Default2(schema, path, value));
}
function FromObject14(schema, references, path, value) {
  let defaulted = Default2(schema, path, value);
  if (!IsObject2(defaulted))
    return defaulted;
  let knownKeys = KeyOfPropertyKeys(schema), knownProperties = { ...defaulted };
  for (let key of knownKeys) {
    if (!HasPropertyKey(knownProperties, key))
      continue;
    if (IsUndefined2(knownProperties[key]) && (!IsUndefined3(schema.properties[key]) || TypeSystemPolicy.IsExactOptionalProperty(knownProperties, key)))
      continue;
    knownProperties[key] = Visit10(schema.properties[key], references, `${path}/${key}`, knownProperties[key]);
  }
  if (!IsSchema(schema.additionalProperties))
    return knownProperties;
  let unknownKeys = Object.getOwnPropertyNames(knownProperties), additionalProperties = schema.additionalProperties, properties = { ...knownProperties };
  for (let key of unknownKeys)
    if (!knownKeys.includes(key))
      properties[key] = Default2(additionalProperties, `${path}/${key}`, properties[key]);
  return properties;
}
function FromRecord9(schema, references, path, value) {
  let defaulted = Default2(schema, path, value);
  if (!IsObject2(value))
    return defaulted;
  let pattern = Object.getOwnPropertyNames(schema.patternProperties)[0], knownKeys = new RegExp(pattern), knownProperties = { ...defaulted };
  for (let key of Object.getOwnPropertyNames(value))
    if (knownKeys.test(key))
      knownProperties[key] = Visit10(schema.patternProperties[pattern], references, `${path}/${key}`, knownProperties[key]);
  if (!IsSchema(schema.additionalProperties))
    return knownProperties;
  let unknownKeys = Object.getOwnPropertyNames(knownProperties), additionalProperties = schema.additionalProperties, properties = { ...knownProperties };
  for (let key of unknownKeys)
    if (!knownKeys.test(key))
      properties[key] = Default2(additionalProperties, `${path}/${key}`, properties[key]);
  return properties;
}
function FromRef10(schema, references, path, value) {
  let target = Deref(schema, references), resolved = Visit10(target, references, path, value);
  return Default2(schema, path, resolved);
}
function FromThis6(schema, references, path, value) {
  let target = Deref(schema, references), resolved = Visit10(target, references, path, value);
  return Default2(schema, path, resolved);
}
function FromTuple11(schema, references, path, value) {
  let value1 = Default2(schema, path, value);
  return IsArray2(schema.items) ? schema.items.map((schema, index) => Visit10(schema, references, `${path}/${index}`, value1[index])) : [];
}
function FromUnion16(schema, references, path, value) {
  for (let subschema of schema.anyOf) {
    if (!Check(subschema, references, value))
      continue;
    let value1 = Visit10(subschema, references, path, value);
    return Default2(schema, path, value1);
  }
  for (let subschema of schema.anyOf) {
    let value1 = Visit10(subschema, references, path, value);
    if (!Check(schema, references, value1))
      continue;
    return Default2(schema, path, value1);
  }
  return Default2(schema, path, value);
}
function Visit10(schema, references, path, value) {
  let references_ = Pushref(schema, references), schema_ = schema;
  switch (schema[Kind]) {
    case "Array":
      return FromArray13(schema_, references_, path, value);
    case "Import":
      return FromImport6(schema_, references_, path, value);
    case "Intersect":
      return FromIntersect14(schema_, references_, path, value);
    case "Not":
      return FromNot6(schema_, references_, path, value);
    case "Object":
      return FromObject14(schema_, references_, path, value);
    case "Record":
      return FromRecord9(schema_, references_, path, value);
    case "Ref":
      return FromRef10(schema_, references_, path, value);
    case "This":
      return FromThis6(schema_, references_, path, value);
    case "Tuple":
      return FromTuple11(schema_, references_, path, value);
    case "Union":
      return FromUnion16(schema_, references_, path, value);
    default:
      return Default2(schema_, path, value);
  }
}
function TransformEncode(schema, references, value) {
  return Visit10(schema, references, "", value);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/value/transform/has.mjs
function FromArray14(schema, references) {
  return IsTransform(schema) || Visit11(schema.items, references);
}
function FromAsyncIterator7(schema, references) {
  return IsTransform(schema) || Visit11(schema.items, references);
}
function FromConstructor7(schema, references) {
  return IsTransform(schema) || Visit11(schema.returns, references) || schema.parameters.some((schema) => Visit11(schema, references));
}
function FromFunction7(schema, references) {
  return IsTransform(schema) || Visit11(schema.returns, references) || schema.parameters.some((schema) => Visit11(schema, references));
}
function FromIntersect15(schema, references) {
  return IsTransform(schema) || IsTransform(schema.unevaluatedProperties) || schema.allOf.some((schema) => Visit11(schema, references));
}
function FromImport7(schema, references) {
  let additional = globalThis.Object.getOwnPropertyNames(schema.$defs).reduce((result, key) => [...result, schema.$defs[key]], []), target = schema.$defs[schema.$ref];
  return IsTransform(schema) || Visit11(target, [...additional, ...references]);
}
function FromIterator7(schema, references) {
  return IsTransform(schema) || Visit11(schema.items, references);
}
function FromNot7(schema, references) {
  return IsTransform(schema) || Visit11(schema.not, references);
}
function FromObject15(schema, references) {
  return IsTransform(schema) || Object.values(schema.properties).some((schema) => Visit11(schema, references)) || IsSchema(schema.additionalProperties) && Visit11(schema.additionalProperties, references);
}
function FromPromise7(schema, references) {
  return IsTransform(schema) || Visit11(schema.item, references);
}
function FromRecord10(schema, references) {
  let pattern = Object.getOwnPropertyNames(schema.patternProperties)[0], property = schema.patternProperties[pattern];
  return IsTransform(schema) || Visit11(property, references) || IsSchema(schema.additionalProperties) && IsTransform(schema.additionalProperties);
}
function FromRef11(schema, references) {
  if (IsTransform(schema))
    return !0;
  return Visit11(Deref(schema, references), references);
}
function FromThis7(schema, references) {
  if (IsTransform(schema))
    return !0;
  return Visit11(Deref(schema, references), references);
}
function FromTuple12(schema, references) {
  return IsTransform(schema) || !IsUndefined2(schema.items) && schema.items.some((schema) => Visit11(schema, references));
}
function FromUnion17(schema, references) {
  return IsTransform(schema) || schema.anyOf.some((schema) => Visit11(schema, references));
}
function Visit11(schema, references) {
  let references_ = Pushref(schema, references), schema_ = schema;
  if (schema.$id && visited.has(schema.$id))
    return !1;
  if (schema.$id)
    visited.add(schema.$id);
  switch (schema[Kind]) {
    case "Array":
      return FromArray14(schema_, references_);
    case "AsyncIterator":
      return FromAsyncIterator7(schema_, references_);
    case "Constructor":
      return FromConstructor7(schema_, references_);
    case "Function":
      return FromFunction7(schema_, references_);
    case "Import":
      return FromImport7(schema_, references_);
    case "Intersect":
      return FromIntersect15(schema_, references_);
    case "Iterator":
      return FromIterator7(schema_, references_);
    case "Not":
      return FromNot7(schema_, references_);
    case "Object":
      return FromObject15(schema_, references_);
    case "Promise":
      return FromPromise7(schema_, references_);
    case "Record":
      return FromRecord10(schema_, references_);
    case "Ref":
      return FromRef11(schema_, references_);
    case "This":
      return FromThis7(schema_, references_);
    case "Tuple":
      return FromTuple12(schema_, references_);
    case "Union":
      return FromUnion17(schema_, references_);
    default:
      return IsTransform(schema);
  }
}
var visited = /* @__PURE__ */ new Set;
function HasTransform(schema, references) {
  return visited.clear(), Visit11(schema, references);
}

// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/value/decode/decode.mjs
function Decode(...args) {
  let [schema, references, value] = args.length === 3 ? [args[0], args[1], args[2]] : [args[0], [], args[1]];
  if (!Check(schema, references, value))
    throw new TransformDecodeCheckError(schema, value, Errors(schema, references, value).First());
  return HasTransform(schema, references) ? TransformDecode(schema, references, value) : value;
}
// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/value/default/default.mjs
function ValueOrDefault(schema, value) {
  let defaultValue = HasPropertyKey(schema, "default") ? schema.default : void 0, clone = IsFunction2(defaultValue) ? defaultValue() : Clone2(defaultValue);
  return IsUndefined2(value) ? clone : IsObject2(value) && IsObject2(clone) ? Object.assign(clone, value) : value;
}
function HasDefaultProperty(schema) {
  return IsKind(schema) && "default" in schema;
}
function FromArray15(schema, references, value) {
  if (IsArray2(value)) {
    for (let i = 0;i < value.length; i++)
      value[i] = Visit12(schema.items, references, value[i]);
    return value;
  }
  let defaulted = ValueOrDefault(schema, value);
  if (!IsArray2(defaulted))
    return defaulted;
  for (let i = 0;i < defaulted.length; i++)
    defaulted[i] = Visit12(schema.items, references, defaulted[i]);
  return defaulted;
}
function FromDate6(schema, references, value) {
  return IsDate2(value) ? value : ValueOrDefault(schema, value);
}
function FromImport8(schema, references, value) {
  let definitions = globalThis.Object.values(schema.$defs), target = schema.$defs[schema.$ref];
  return Visit12(target, [...references, ...definitions], value);
}
function FromIntersect16(schema, references, value) {
  let defaulted = ValueOrDefault(schema, value);
  return schema.allOf.reduce((acc, schema) => {
    let next = Visit12(schema, references, defaulted);
    return IsObject2(next) ? { ...acc, ...next } : next;
  }, {});
}
function FromObject16(schema, references, value) {
  let defaulted = ValueOrDefault(schema, value);
  if (!IsObject2(defaulted))
    return defaulted;
  let knownPropertyKeys = Object.getOwnPropertyNames(schema.properties);
  for (let key of knownPropertyKeys) {
    let propertyValue = Visit12(schema.properties[key], references, defaulted[key]);
    if (IsUndefined2(propertyValue))
      continue;
    defaulted[key] = Visit12(schema.properties[key], references, defaulted[key]);
  }
  if (!HasDefaultProperty(schema.additionalProperties))
    return defaulted;
  for (let key of Object.getOwnPropertyNames(defaulted)) {
    if (knownPropertyKeys.includes(key))
      continue;
    defaulted[key] = Visit12(schema.additionalProperties, references, defaulted[key]);
  }
  return defaulted;
}
function FromRecord11(schema, references, value) {
  let defaulted = ValueOrDefault(schema, value);
  if (!IsObject2(defaulted))
    return defaulted;
  let additionalPropertiesSchema = schema.additionalProperties, [propertyKeyPattern, propertySchema] = Object.entries(schema.patternProperties)[0], knownPropertyKey = new RegExp(propertyKeyPattern);
  for (let key of Object.getOwnPropertyNames(defaulted)) {
    if (!(knownPropertyKey.test(key) && HasDefaultProperty(propertySchema)))
      continue;
    defaulted[key] = Visit12(propertySchema, references, defaulted[key]);
  }
  if (!HasDefaultProperty(additionalPropertiesSchema))
    return defaulted;
  for (let key of Object.getOwnPropertyNames(defaulted)) {
    if (knownPropertyKey.test(key))
      continue;
    defaulted[key] = Visit12(additionalPropertiesSchema, references, defaulted[key]);
  }
  return defaulted;
}
function FromRef12(schema, references, value) {
  return Visit12(Deref(schema, references), references, ValueOrDefault(schema, value));
}
function FromThis8(schema, references, value) {
  return Visit12(Deref(schema, references), references, value);
}
function FromTuple13(schema, references, value) {
  let defaulted = ValueOrDefault(schema, value);
  if (!IsArray2(defaulted) || IsUndefined2(schema.items))
    return defaulted;
  let [items, max] = [schema.items, Math.max(schema.items.length, defaulted.length)];
  for (let i = 0;i < max; i++)
    if (i < items.length)
      defaulted[i] = Visit12(items[i], references, defaulted[i]);
  return defaulted;
}
function FromUnion18(schema, references, value) {
  let defaulted = ValueOrDefault(schema, value);
  for (let inner of schema.anyOf) {
    let result = Visit12(inner, references, Clone2(defaulted));
    if (Check(inner, references, result))
      return result;
  }
  return defaulted;
}
function Visit12(schema, references, value) {
  let references_ = Pushref(schema, references), schema_ = schema;
  switch (schema_[Kind]) {
    case "Array":
      return FromArray15(schema_, references_, value);
    case "Date":
      return FromDate6(schema_, references_, value);
    case "Import":
      return FromImport8(schema_, references_, value);
    case "Intersect":
      return FromIntersect16(schema_, references_, value);
    case "Object":
      return FromObject16(schema_, references_, value);
    case "Record":
      return FromRecord11(schema_, references_, value);
    case "Ref":
      return FromRef12(schema_, references_, value);
    case "This":
      return FromThis8(schema_, references_, value);
    case "Tuple":
      return FromTuple13(schema_, references_, value);
    case "Union":
      return FromUnion18(schema_, references_, value);
    default:
      return ValueOrDefault(schema_, value);
  }
}
function Default3(...args) {
  return args.length === 3 ? Visit12(args[0], args[1], args[2]) : Visit12(args[0], [], args[1]);
}
// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/value/encode/encode.mjs
function Encode(...args) {
  let [schema, references, value] = args.length === 3 ? [args[0], args[1], args[2]] : [args[0], [], args[1]], encoded = HasTransform(schema, references) ? TransformEncode(schema, references, value) : value;
  if (!Check(schema, references, encoded))
    throw new TransformEncodeCheckError(schema, encoded, Errors(schema, references, encoded).First());
  return encoded;
}
// ../../../mcpdict-backend/node_modules/@sinclair/typebox/build/esm/compiler/compiler.mjs
class TypeCheck {
  constructor(schema, references, checkFunc, code) {
    this.schema = schema, this.references = references, this.checkFunc = checkFunc, this.code = code, this.hasTransform = HasTransform(schema, references);
  }
  Code() {
    return this.code;
  }
  Schema() {
    return this.schema;
  }
  References() {
    return this.references;
  }
  Errors(value) {
    return Errors(this.schema, this.references, value);
  }
  Check(value) {
    return this.checkFunc(value);
  }
  Decode(value) {
    if (!this.checkFunc(value))
      throw new TransformDecodeCheckError(this.schema, value, this.Errors(value).First());
    return this.hasTransform ? TransformDecode(this.schema, this.references, value) : value;
  }
  Encode(value) {
    let encoded = this.hasTransform ? TransformEncode(this.schema, this.references, value) : value;
    if (!this.checkFunc(encoded))
      throw new TransformEncodeCheckError(this.schema, value, this.Errors(value).First());
    return encoded;
  }
}
var Character;
(function(Character) {
  function DollarSign(code) {
    return code === 36;
  }
  Character.DollarSign = DollarSign;
  function IsUnderscore(code) {
    return code === 95;
  }
  Character.IsUnderscore = IsUnderscore;
  function IsAlpha(code) {
    return code >= 65 && code <= 90 || code >= 97 && code <= 122;
  }
  Character.IsAlpha = IsAlpha;
  function IsNumeric(code) {
    return code >= 48 && code <= 57;
  }
  Character.IsNumeric = IsNumeric;
})(Character || (Character = {}));
var MemberExpression;
(function(MemberExpression) {
  function IsFirstCharacterNumeric(value) {
    if (value.length === 0)
      return !1;
    return Character.IsNumeric(value.charCodeAt(0));
  }
  function IsAccessor(value) {
    if (IsFirstCharacterNumeric(value))
      return !1;
    for (let i = 0;i < value.length; i++) {
      let code = value.charCodeAt(i);
      if (!(Character.IsAlpha(code) || Character.IsNumeric(code) || Character.DollarSign(code) || Character.IsUnderscore(code)))
        return !1;
    }
    return !0;
  }
  function EscapeHyphen(key) {
    return key.replace(/'/g, "\\'");
  }
  function Encode(object, key) {
    return IsAccessor(key) ? `${object}.${key}` : `${object}['${EscapeHyphen(key)}']`;
  }
  MemberExpression.Encode = Encode;
})(MemberExpression || (MemberExpression = {}));
var Identifier;
(function(Identifier) {
  function Encode($id) {
    let buffer = [];
    for (let i = 0;i < $id.length; i++) {
      let code = $id.charCodeAt(i);
      if (Character.IsNumeric(code) || Character.IsAlpha(code))
        buffer.push($id.charAt(i));
      else
        buffer.push(`_${code}_`);
    }
    return buffer.join("").replace(/__/g, "_");
  }
  Identifier.Encode = Encode;
})(Identifier || (Identifier = {}));
var LiteralString;
(function(LiteralString) {
  function Escape(content) {
    return content.replace(/'/g, "\\'");
  }
  LiteralString.Escape = Escape;
})(LiteralString || (LiteralString = {}));

class TypeCompilerUnknownTypeError extends TypeBoxError {
  constructor(schema) {
    super("Unknown type");
    this.schema = schema;
  }
}

class TypeCompilerTypeGuardError extends TypeBoxError {
  constructor(schema) {
    super("Preflight validation check failed to guard for the given schema");
    this.schema = schema;
  }
}
var Policy;
(function(Policy) {
  function IsExactOptionalProperty(value, key, expression) {
    return TypeSystemPolicy.ExactOptionalPropertyTypes ? `('${key}' in ${value} ? ${expression} : true)` : `(${MemberExpression.Encode(value, key)} !== undefined ? ${expression} : true)`;
  }
  Policy.IsExactOptionalProperty = IsExactOptionalProperty;
  function IsObjectLike(value) {
    return !TypeSystemPolicy.AllowArrayObject ? `(typeof ${value} === 'object' && ${value} !== null && !Array.isArray(${value}))` : `(typeof ${value} === 'object' && ${value} !== null)`;
  }
  Policy.IsObjectLike = IsObjectLike;
  function IsRecordLike(value) {
    return !TypeSystemPolicy.AllowArrayObject ? `(typeof ${value} === 'object' && ${value} !== null && !Array.isArray(${value}) && !(${value} instanceof Date) && !(${value} instanceof Uint8Array))` : `(typeof ${value} === 'object' && ${value} !== null && !(${value} instanceof Date) && !(${value} instanceof Uint8Array))`;
  }
  Policy.IsRecordLike = IsRecordLike;
  function IsNumberLike(value) {
    return TypeSystemPolicy.AllowNaN ? `typeof ${value} === 'number'` : `Number.isFinite(${value})`;
  }
  Policy.IsNumberLike = IsNumberLike;
  function IsVoidLike(value) {
    return TypeSystemPolicy.AllowNullVoid ? `(${value} === undefined || ${value} === null)` : `${value} === undefined`;
  }
  Policy.IsVoidLike = IsVoidLike;
})(Policy || (Policy = {}));
var TypeCompiler;
(function(TypeCompiler) {
  function IsAnyOrUnknown(schema) {
    return schema[Kind] === "Any" || schema[Kind] === "Unknown";
  }
  function* FromAny(schema, references, value) {
    yield "true";
  }
  function* FromArgument(schema, references, value) {
    yield "true";
  }
  function* FromArray(schema, references, value) {
    yield `Array.isArray(${value})`;
    let [parameter, accumulator] = [CreateParameter("value", "any"), CreateParameter("acc", "number")];
    if (IsNumber2(schema.maxItems))
      yield `${value}.length <= ${schema.maxItems}`;
    if (IsNumber2(schema.minItems))
      yield `${value}.length >= ${schema.minItems}`;
    let elementExpression = CreateExpression(schema.items, references, "value");
    if (yield `${value}.every((${parameter}) => ${elementExpression})`, IsSchema2(schema.contains) || IsNumber2(schema.minContains) || IsNumber2(schema.maxContains)) {
      let containsSchema = IsSchema2(schema.contains) ? schema.contains : Never(), checkExpression = CreateExpression(containsSchema, references, "value"), checkMinContains = IsNumber2(schema.minContains) ? [`(count >= ${schema.minContains})`] : [], checkMaxContains = IsNumber2(schema.maxContains) ? [`(count <= ${schema.maxContains})`] : [], checkCount = `const count = value.reduce((${accumulator}, ${parameter}) => ${checkExpression} ? acc + 1 : acc, 0)`, check = ["(count > 0)", ...checkMinContains, ...checkMaxContains].join(" && ");
      yield `((${parameter}) => { ${checkCount}; return ${check}})(${value})`;
    }
    if (schema.uniqueItems === !0)
      yield `((${parameter}) => { const set = new Set(); for(const element of value) { const hashed = hash(element); if(set.has(hashed)) { return false } else { set.add(hashed) } } return true } )(${value})`;
  }
  function* FromAsyncIterator(schema, references, value) {
    yield `(typeof value === 'object' && Symbol.asyncIterator in ${value})`;
  }
  function* FromBigInt(schema, references, value) {
    if (yield `(typeof ${value} === 'bigint')`, IsBigInt2(schema.exclusiveMaximum))
      yield `${value} < BigInt(${schema.exclusiveMaximum})`;
    if (IsBigInt2(schema.exclusiveMinimum))
      yield `${value} > BigInt(${schema.exclusiveMinimum})`;
    if (IsBigInt2(schema.maximum))
      yield `${value} <= BigInt(${schema.maximum})`;
    if (IsBigInt2(schema.minimum))
      yield `${value} >= BigInt(${schema.minimum})`;
    if (IsBigInt2(schema.multipleOf))
      yield `(${value} % BigInt(${schema.multipleOf})) === 0`;
  }
  function* FromBoolean(schema, references, value) {
    yield `(typeof ${value} === 'boolean')`;
  }
  function* FromConstructor(schema, references, value) {
    yield* Visit(schema.returns, references, `${value}.prototype`);
  }
  function* FromDate(schema, references, value) {
    if (yield `(${value} instanceof Date) && Number.isFinite(${value}.getTime())`, IsNumber2(schema.exclusiveMaximumTimestamp))
      yield `${value}.getTime() < ${schema.exclusiveMaximumTimestamp}`;
    if (IsNumber2(schema.exclusiveMinimumTimestamp))
      yield `${value}.getTime() > ${schema.exclusiveMinimumTimestamp}`;
    if (IsNumber2(schema.maximumTimestamp))
      yield `${value}.getTime() <= ${schema.maximumTimestamp}`;
    if (IsNumber2(schema.minimumTimestamp))
      yield `${value}.getTime() >= ${schema.minimumTimestamp}`;
    if (IsNumber2(schema.multipleOfTimestamp))
      yield `(${value}.getTime() % ${schema.multipleOfTimestamp}) === 0`;
  }
  function* FromFunction(schema, references, value) {
    yield `(typeof ${value} === 'function')`;
  }
  function* FromImport(schema, references, value) {
    let members = globalThis.Object.getOwnPropertyNames(schema.$defs).reduce((result, key) => [...result, schema.$defs[key]], []);
    yield* Visit(Ref(schema.$ref), [...references, ...members], value);
  }
  function* FromInteger(schema, references, value) {
    if (yield `Number.isInteger(${value})`, IsNumber2(schema.exclusiveMaximum))
      yield `${value} < ${schema.exclusiveMaximum}`;
    if (IsNumber2(schema.exclusiveMinimum))
      yield `${value} > ${schema.exclusiveMinimum}`;
    if (IsNumber2(schema.maximum))
      yield `${value} <= ${schema.maximum}`;
    if (IsNumber2(schema.minimum))
      yield `${value} >= ${schema.minimum}`;
    if (IsNumber2(schema.multipleOf))
      yield `(${value} % ${schema.multipleOf}) === 0`;
  }
  function* FromIntersect(schema, references, value) {
    let check1 = schema.allOf.map((schema) => CreateExpression(schema, references, value)).join(" && ");
    if (schema.unevaluatedProperties === !1) {
      let keyCheck = CreateVariable(`${new RegExp(KeyOfPattern(schema))};`), check2 = `Object.getOwnPropertyNames(${value}).every(key => ${keyCheck}.test(key))`;
      yield `(${check1} && ${check2})`;
    } else if (IsSchema2(schema.unevaluatedProperties)) {
      let keyCheck = CreateVariable(`${new RegExp(KeyOfPattern(schema))};`), check2 = `Object.getOwnPropertyNames(${value}).every(key => ${keyCheck}.test(key) || ${CreateExpression(schema.unevaluatedProperties, references, `${value}[key]`)})`;
      yield `(${check1} && ${check2})`;
    } else
      yield `(${check1})`;
  }
  function* FromIterator(schema, references, value) {
    yield `(typeof value === 'object' && Symbol.iterator in ${value})`;
  }
  function* FromLiteral(schema, references, value) {
    if (typeof schema.const === "number" || typeof schema.const === "boolean")
      yield `(${value} === ${schema.const})`;
    else
      yield `(${value} === '${LiteralString.Escape(schema.const)}')`;
  }
  function* FromNever(schema, references, value) {
    yield "false";
  }
  function* FromNot(schema, references, value) {
    yield `(!${CreateExpression(schema.not, references, value)})`;
  }
  function* FromNull(schema, references, value) {
    yield `(${value} === null)`;
  }
  function* FromNumber(schema, references, value) {
    if (yield Policy.IsNumberLike(value), IsNumber2(schema.exclusiveMaximum))
      yield `${value} < ${schema.exclusiveMaximum}`;
    if (IsNumber2(schema.exclusiveMinimum))
      yield `${value} > ${schema.exclusiveMinimum}`;
    if (IsNumber2(schema.maximum))
      yield `${value} <= ${schema.maximum}`;
    if (IsNumber2(schema.minimum))
      yield `${value} >= ${schema.minimum}`;
    if (IsNumber2(schema.multipleOf))
      yield `(${value} % ${schema.multipleOf}) === 0`;
  }
  function* FromObject(schema, references, value) {
    if (yield Policy.IsObjectLike(value), IsNumber2(schema.minProperties))
      yield `Object.getOwnPropertyNames(${value}).length >= ${schema.minProperties}`;
    if (IsNumber2(schema.maxProperties))
      yield `Object.getOwnPropertyNames(${value}).length <= ${schema.maxProperties}`;
    let knownKeys = Object.getOwnPropertyNames(schema.properties);
    for (let knownKey of knownKeys) {
      let memberExpression = MemberExpression.Encode(value, knownKey), property = schema.properties[knownKey];
      if (schema.required && schema.required.includes(knownKey)) {
        if (yield* Visit(property, references, memberExpression), ExtendsUndefinedCheck(property) || IsAnyOrUnknown(property))
          yield `('${knownKey}' in ${value})`;
      } else {
        let expression = CreateExpression(property, references, memberExpression);
        yield Policy.IsExactOptionalProperty(value, knownKey, expression);
      }
    }
    if (schema.additionalProperties === !1)
      if (schema.required && schema.required.length === knownKeys.length)
        yield `Object.getOwnPropertyNames(${value}).length === ${knownKeys.length}`;
      else {
        let keys = `[${knownKeys.map((key) => `'${key}'`).join(", ")}]`;
        yield `Object.getOwnPropertyNames(${value}).every(key => ${keys}.includes(key))`;
      }
    if (typeof schema.additionalProperties === "object") {
      let expression = CreateExpression(schema.additionalProperties, references, `${value}[key]`), keys = `[${knownKeys.map((key) => `'${key}'`).join(", ")}]`;
      yield `(Object.getOwnPropertyNames(${value}).every(key => ${keys}.includes(key) || ${expression}))`;
    }
  }
  function* FromPromise(schema, references, value) {
    yield `${value} instanceof Promise`;
  }
  function* FromRecord(schema, references, value) {
    if (yield Policy.IsRecordLike(value), IsNumber2(schema.minProperties))
      yield `Object.getOwnPropertyNames(${value}).length >= ${schema.minProperties}`;
    if (IsNumber2(schema.maxProperties))
      yield `Object.getOwnPropertyNames(${value}).length <= ${schema.maxProperties}`;
    let [patternKey, patternSchema] = Object.entries(schema.patternProperties)[0], variable = CreateVariable(`${new RegExp(patternKey)}`), check1 = CreateExpression(patternSchema, references, "value"), check2 = IsSchema2(schema.additionalProperties) ? CreateExpression(schema.additionalProperties, references, value) : schema.additionalProperties === !1 ? "false" : "true", expression = `(${variable}.test(key) ? ${check1} : ${check2})`;
    yield `(Object.entries(${value}).every(([key, value]) => ${expression}))`;
  }
  function* FromRef(schema, references, value) {
    let target = Deref(schema, references);
    if (state.functions.has(schema.$ref))
      return yield `${CreateFunctionName(schema.$ref)}(${value})`;
    yield* Visit(target, references, value);
  }
  function* FromRegExp(schema, references, value) {
    let variable = CreateVariable(`${new RegExp(schema.source, schema.flags)};`);
    if (yield `(typeof ${value} === 'string')`, IsNumber2(schema.maxLength))
      yield `${value}.length <= ${schema.maxLength}`;
    if (IsNumber2(schema.minLength))
      yield `${value}.length >= ${schema.minLength}`;
    yield `${variable}.test(${value})`;
  }
  function* FromString(schema, references, value) {
    if (yield `(typeof ${value} === 'string')`, IsNumber2(schema.maxLength))
      yield `${value}.length <= ${schema.maxLength}`;
    if (IsNumber2(schema.minLength))
      yield `${value}.length >= ${schema.minLength}`;
    if (schema.pattern !== void 0)
      yield `${CreateVariable(`${new RegExp(schema.pattern)};`)}.test(${value})`;
    if (schema.format !== void 0)
      yield `format('${schema.format}', ${value})`;
  }
  function* FromSymbol(schema, references, value) {
    yield `(typeof ${value} === 'symbol')`;
  }
  function* FromTemplateLiteral(schema, references, value) {
    yield `(typeof ${value} === 'string')`, yield `${CreateVariable(`${new RegExp(schema.pattern)};`)}.test(${value})`;
  }
  function* FromThis(schema, references, value) {
    yield `${CreateFunctionName(schema.$ref)}(${value})`;
  }
  function* FromTuple(schema, references, value) {
    if (yield `Array.isArray(${value})`, schema.items === void 0)
      return yield `${value}.length === 0`;
    yield `(${value}.length === ${schema.maxItems})`;
    for (let i = 0;i < schema.items.length; i++)
      yield `${CreateExpression(schema.items[i], references, `${value}[${i}]`)}`;
  }
  function* FromUndefined(schema, references, value) {
    yield `${value} === undefined`;
  }
  function* FromUnion(schema, references, value) {
    yield `(${schema.anyOf.map((schema) => CreateExpression(schema, references, value)).join(" || ")})`;
  }
  function* FromUint8Array(schema, references, value) {
    if (yield `${value} instanceof Uint8Array`, IsNumber2(schema.maxByteLength))
      yield `(${value}.length <= ${schema.maxByteLength})`;
    if (IsNumber2(schema.minByteLength))
      yield `(${value}.length >= ${schema.minByteLength})`;
  }
  function* FromUnknown(schema, references, value) {
    yield "true";
  }
  function* FromVoid(schema, references, value) {
    yield Policy.IsVoidLike(value);
  }
  function* FromKind(schema, references, value) {
    let instance = state.instances.size;
    state.instances.set(instance, schema), yield `kind('${schema[Kind]}', ${instance}, ${value})`;
  }
  function* Visit(schema, references, value, useHoisting = !0) {
    let references_ = IsString2(schema.$id) ? [...references, schema] : references, schema_ = schema;
    if (useHoisting && IsString2(schema.$id)) {
      let functionName = CreateFunctionName(schema.$id);
      if (state.functions.has(functionName))
        return yield `${functionName}(${value})`;
      else {
        state.functions.set(functionName, "<deferred>");
        let functionCode = CreateFunction(functionName, schema, references, "value", !1);
        return state.functions.set(functionName, functionCode), yield `${functionName}(${value})`;
      }
    }
    switch (schema_[Kind]) {
      case "Any":
        return yield* FromAny(schema_, references_, value);
      case "Argument":
        return yield* FromArgument(schema_, references_, value);
      case "Array":
        return yield* FromArray(schema_, references_, value);
      case "AsyncIterator":
        return yield* FromAsyncIterator(schema_, references_, value);
      case "BigInt":
        return yield* FromBigInt(schema_, references_, value);
      case "Boolean":
        return yield* FromBoolean(schema_, references_, value);
      case "Constructor":
        return yield* FromConstructor(schema_, references_, value);
      case "Date":
        return yield* FromDate(schema_, references_, value);
      case "Function":
        return yield* FromFunction(schema_, references_, value);
      case "Import":
        return yield* FromImport(schema_, references_, value);
      case "Integer":
        return yield* FromInteger(schema_, references_, value);
      case "Intersect":
        return yield* FromIntersect(schema_, references_, value);
      case "Iterator":
        return yield* FromIterator(schema_, references_, value);
      case "Literal":
        return yield* FromLiteral(schema_, references_, value);
      case "Never":
        return yield* FromNever(schema_, references_, value);
      case "Not":
        return yield* FromNot(schema_, references_, value);
      case "Null":
        return yield* FromNull(schema_, references_, value);
      case "Number":
        return yield* FromNumber(schema_, references_, value);
      case "Object":
        return yield* FromObject(schema_, references_, value);
      case "Promise":
        return yield* FromPromise(schema_, references_, value);
      case "Record":
        return yield* FromRecord(schema_, references_, value);
      case "Ref":
        return yield* FromRef(schema_, references_, value);
      case "RegExp":
        return yield* FromRegExp(schema_, references_, value);
      case "String":
        return yield* FromString(schema_, references_, value);
      case "Symbol":
        return yield* FromSymbol(schema_, references_, value);
      case "TemplateLiteral":
        return yield* FromTemplateLiteral(schema_, references_, value);
      case "This":
        return yield* FromThis(schema_, references_, value);
      case "Tuple":
        return yield* FromTuple(schema_, references_, value);
      case "Undefined":
        return yield* FromUndefined(schema_, references_, value);
      case "Union":
        return yield* FromUnion(schema_, references_, value);
      case "Uint8Array":
        return yield* FromUint8Array(schema_, references_, value);
      case "Unknown":
        return yield* FromUnknown(schema_, references_, value);
      case "Void":
        return yield* FromVoid(schema_, references_, value);
      default:
        if (!Has2(schema_[Kind]))
          throw new TypeCompilerUnknownTypeError(schema);
        return yield* FromKind(schema_, references_, value);
    }
  }
  let state = {
    language: "javascript",
    functions: /* @__PURE__ */ new Map,
    variables: /* @__PURE__ */ new Map,
    instances: /* @__PURE__ */ new Map
  };
  function CreateExpression(schema, references, value, useHoisting = !0) {
    return `(${[...Visit(schema, references, value, useHoisting)].join(" && ")})`;
  }
  function CreateFunctionName($id) {
    return `check_${Identifier.Encode($id)}`;
  }
  function CreateVariable(expression) {
    let variableName = `local_${state.variables.size}`;
    return state.variables.set(variableName, `const ${variableName} = ${expression}`), variableName;
  }
  function CreateFunction(name, schema, references, value, useHoisting = !0) {
    let [newline, pad] = [`
`, (length) => "".padStart(length, " ")], parameter = CreateParameter("value", "any"), returns = CreateReturns("boolean"), expression = [...Visit(schema, references, value, useHoisting)].map((expression) => `${pad(4)}${expression}`).join(` &&${newline}`);
    return `function ${name}(${parameter})${returns} {${newline}${pad(2)}return (${newline}${expression}${newline}${pad(2)})
}`;
  }
  function CreateParameter(name, type) {
    let annotation = state.language === "typescript" ? `: ${type}` : "";
    return `${name}${annotation}`;
  }
  function CreateReturns(type) {
    return state.language === "typescript" ? `: ${type}` : "";
  }
  function Build(schema, references, options) {
    let functionCode = CreateFunction("check", schema, references, "value"), parameter = CreateParameter("value", "any"), returns = CreateReturns("boolean"), functions = [...state.functions.values()], variables = [...state.variables.values()], checkFunction = IsString2(schema.$id) ? `return function check(${parameter})${returns} {
  return ${CreateFunctionName(schema.$id)}(value)
}` : `return ${functionCode}`;
    return [...variables, ...functions, checkFunction].join(`
`);
  }
  function Code(...args) {
    let defaults = { language: "javascript" }, [schema, references, options] = args.length === 2 && IsArray2(args[1]) ? [args[0], args[1], defaults] : args.length === 2 && !IsArray2(args[1]) ? [args[0], [], args[1]] : args.length === 3 ? [args[0], args[1], args[2]] : args.length === 1 ? [args[0], [], defaults] : [null, [], defaults];
    if (state.language = options.language, state.variables.clear(), state.functions.clear(), state.instances.clear(), !IsSchema2(schema))
      throw new TypeCompilerTypeGuardError(schema);
    for (let schema of references)
      if (!IsSchema2(schema))
        throw new TypeCompilerTypeGuardError(schema);
    return Build(schema, references, options);
  }
  TypeCompiler.Code = Code;
  function Compile(schema, references = []) {
    let generatedCode = Code(schema, references, { language: "javascript" }), compiledFunction = globalThis.Function("kind", "format", "hash", generatedCode), instances = new Map(state.instances);
    function typeRegistryFunction(kind, instance, value) {
      if (!Has2(kind) || !instances.has(instance))
        return !1;
      let checkFunc = Get2(kind), schema = instances.get(instance);
      return checkFunc(schema, value);
    }
    function formatRegistryFunction(format, value) {
      if (!Has(format))
        return !1;
      return Get(format)(value);
    }
    function hashFunction(value) {
      return Hash(value);
    }
    let checkFunction = compiledFunction(typeRegistryFunction, formatRegistryFunction, hashFunction);
    return new TypeCheck(schema, references, checkFunction, generatedCode);
  }
  TypeCompiler.Compile = Compile;
})(TypeCompiler || (TypeCompiler = {}));

// ../../../mcpdict-backend/node_modules/elysia/dist/bun/index.js
var __create2 = Object.create, { getPrototypeOf: __getProtoOf2, defineProperty: __defProp2, getOwnPropertyNames: __getOwnPropNames2 } = Object, __hasOwnProp2 = Object.prototype.hasOwnProperty, __toESM2 = (mod, isNodeMode, target) => {
  target = mod != null ? __create2(__getProtoOf2(mod)) : {};
  let to = isNodeMode || !mod || !mod.__esModule ? __defProp2(target, "default", { value: mod, enumerable: !0 }) : target;
  for (let key of __getOwnPropNames2(mod))
    if (!__hasOwnProp2.call(to, key))
      __defProp2(to, key, { get: () => mod[key], enumerable: !0 });
  return to;
}, __commonJS2 = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);
var require_fast_decode_uri_component = __commonJS2((exports, module) => {
  var UTF8_ACCEPT = 12, UTF8_REJECT = 0, UTF8_DATA = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 8, 7, 7, 10, 9, 9, 9, 11, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12, 0, 0, 0, 0, 24, 36, 48, 60, 72, 84, 96, 0, 12, 12, 12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 24, 0, 0, 0, 0, 0, 0, 0, 0, 0, 24, 24, 24, 0, 0, 0, 0, 0, 0, 0, 0, 0, 24, 24, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 48, 48, 48, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 48, 48, 0, 0, 0, 0, 0, 0, 0, 0, 0, 48, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 127, 63, 63, 63, 0, 31, 15, 15, 15, 7, 7, 7];
  function decodeURIComponent2(uri) {
    var percentPosition = uri.indexOf("%");
    if (percentPosition === -1)
      return uri;
    var length = uri.length, decoded = "", last = 0, codepoint = 0, startOfOctets = percentPosition, state = UTF8_ACCEPT;
    while (percentPosition > -1 && percentPosition < length) {
      var high = hexCodeToInt(uri[percentPosition + 1], 4), low = hexCodeToInt(uri[percentPosition + 2], 0), byte = high | low, type = UTF8_DATA[byte];
      if (state = UTF8_DATA[256 + state + type], codepoint = codepoint << 6 | byte & UTF8_DATA[364 + type], state === UTF8_ACCEPT)
        decoded += uri.slice(last, startOfOctets), decoded += codepoint <= 65535 ? String.fromCharCode(codepoint) : String.fromCharCode(55232 + (codepoint >> 10), 56320 + (codepoint & 1023)), codepoint = 0, last = percentPosition + 3, percentPosition = startOfOctets = uri.indexOf("%", last);
      else if (state === UTF8_REJECT)
        return null;
      else {
        if (percentPosition += 3, percentPosition < length && uri.charCodeAt(percentPosition) === 37)
          continue;
        return null;
      }
    }
    return decoded + uri.slice(last);
  }
  var HEX = { "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9, a: 10, A: 10, b: 11, B: 11, c: 12, C: 12, d: 13, D: 13, e: 14, E: 14, f: 15, F: 15 };
  function hexCodeToInt(c, shift) {
    var i = HEX[c];
    return i === void 0 ? 255 : i << shift;
  }
  module.exports = decodeURIComponent2;
}), require_dist = __commonJS2((exports) => {
  Object.defineProperty(exports, "__esModule", { value: !0 }), exports.parseCookie = parseCookie, exports.parse = parseCookie, exports.stringifyCookie = stringifyCookie, exports.stringifySetCookie = stringifySetCookie, exports.serialize = stringifySetCookie, exports.parseSetCookie = parseSetCookie, exports.stringifySetCookie = stringifySetCookie, exports.serialize = stringifySetCookie;
  var cookieNameRegExp = /^[\u0021-\u003A\u003C\u003E-\u007E]+$/, cookieValueRegExp = /^[\u0021-\u003A\u003C-\u007E]*$/, domainValueRegExp = /^([.]?[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)([.][a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/i, pathValueRegExp = /^[\u0020-\u003A\u003D-\u007E]*$/, maxAgeRegExp = /^-?\d+$/, __toString = Object.prototype.toString, NullObject = (() => {
    let C = function() {};
    return C.prototype = Object.create(null), C;
  })();
  function parseCookie(str, options) {
    let obj = new NullObject, len = str.length;
    if (len < 2)
      return obj;
    let dec = options?.decode || decode, index = 0;
    do {
      let eqIdx = eqIndex(str, index, len);
      if (eqIdx === -1)
        break;
      let endIdx = endIndex(str, index, len);
      if (eqIdx > endIdx) {
        index = str.lastIndexOf(";", eqIdx - 1) + 1;
        continue;
      }
      let key = valueSlice(str, index, eqIdx);
      if (obj[key] === void 0)
        obj[key] = dec(valueSlice(str, eqIdx + 1, endIdx));
      index = endIdx + 1;
    } while (index < len);
    return obj;
  }
  function stringifyCookie(cookie, options) {
    let enc = options?.encode || encodeURIComponent, cookieStrings = [];
    for (let name of Object.keys(cookie)) {
      let val = cookie[name];
      if (val === void 0)
        continue;
      if (!cookieNameRegExp.test(name))
        throw TypeError(`cookie name is invalid: ${name}`);
      let value = enc(val);
      if (!cookieValueRegExp.test(value))
        throw TypeError(`cookie val is invalid: ${val}`);
      cookieStrings.push(`${name}=${value}`);
    }
    return cookieStrings.join("; ");
  }
  function stringifySetCookie(_name, _val, _opts) {
    let cookie = typeof _name === "object" ? _name : { ..._opts, name: _name, value: String(_val) }, enc = (typeof _val === "object" ? _val : _opts)?.encode || encodeURIComponent;
    if (!cookieNameRegExp.test(cookie.name))
      throw TypeError(`argument name is invalid: ${cookie.name}`);
    let value = cookie.value ? enc(cookie.value) : "";
    if (!cookieValueRegExp.test(value))
      throw TypeError(`argument val is invalid: ${cookie.value}`);
    let str = cookie.name + "=" + value;
    if (cookie.maxAge !== void 0) {
      if (!Number.isInteger(cookie.maxAge))
        throw TypeError(`option maxAge is invalid: ${cookie.maxAge}`);
      str += "; Max-Age=" + cookie.maxAge;
    }
    if (cookie.domain) {
      if (!domainValueRegExp.test(cookie.domain))
        throw TypeError(`option domain is invalid: ${cookie.domain}`);
      str += "; Domain=" + cookie.domain;
    }
    if (cookie.path) {
      if (!pathValueRegExp.test(cookie.path))
        throw TypeError(`option path is invalid: ${cookie.path}`);
      str += "; Path=" + cookie.path;
    }
    if (cookie.expires) {
      if (!isDate(cookie.expires) || !Number.isFinite(cookie.expires.valueOf()))
        throw TypeError(`option expires is invalid: ${cookie.expires}`);
      str += "; Expires=" + cookie.expires.toUTCString();
    }
    if (cookie.httpOnly)
      str += "; HttpOnly";
    if (cookie.secure)
      str += "; Secure";
    if (cookie.partitioned)
      str += "; Partitioned";
    if (cookie.priority)
      switch (typeof cookie.priority === "string" ? cookie.priority.toLowerCase() : void 0) {
        case "low":
          str += "; Priority=Low";
          break;
        case "medium":
          str += "; Priority=Medium";
          break;
        case "high":
          str += "; Priority=High";
          break;
        default:
          throw TypeError(`option priority is invalid: ${cookie.priority}`);
      }
    if (cookie.sameSite)
      switch (typeof cookie.sameSite === "string" ? cookie.sameSite.toLowerCase() : cookie.sameSite) {
        case !0:
        case "strict":
          str += "; SameSite=Strict";
          break;
        case "lax":
          str += "; SameSite=Lax";
          break;
        case "none":
          str += "; SameSite=None";
          break;
        default:
          throw TypeError(`option sameSite is invalid: ${cookie.sameSite}`);
      }
    return str;
  }
  function parseSetCookie(str, options) {
    let dec = options?.decode || decode, len = str.length, endIdx = endIndex(str, 0, len), eqIdx = eqIndex(str, 0, endIdx), setCookie = eqIdx === -1 ? { name: "", value: dec(valueSlice(str, 0, endIdx)) } : { name: valueSlice(str, 0, eqIdx), value: dec(valueSlice(str, eqIdx + 1, endIdx)) }, index = endIdx + 1;
    while (index < len) {
      let endIdx2 = endIndex(str, index, len), eqIdx2 = eqIndex(str, index, endIdx2), attr = eqIdx2 === -1 ? valueSlice(str, index, endIdx2) : valueSlice(str, index, eqIdx2), val = eqIdx2 === -1 ? void 0 : valueSlice(str, eqIdx2 + 1, endIdx2);
      switch (attr.toLowerCase()) {
        case "httponly":
          setCookie.httpOnly = !0;
          break;
        case "secure":
          setCookie.secure = !0;
          break;
        case "partitioned":
          setCookie.partitioned = !0;
          break;
        case "domain":
          setCookie.domain = val;
          break;
        case "path":
          setCookie.path = val;
          break;
        case "max-age":
          if (val && maxAgeRegExp.test(val))
            setCookie.maxAge = Number(val);
          break;
        case "expires":
          if (!val)
            break;
          let date2 = new Date(val);
          if (Number.isFinite(date2.valueOf()))
            setCookie.expires = date2;
          break;
        case "priority":
          if (!val)
            break;
          let priority = val.toLowerCase();
          if (priority === "low" || priority === "medium" || priority === "high")
            setCookie.priority = priority;
          break;
        case "samesite":
          if (!val)
            break;
          let sameSite = val.toLowerCase();
          if (sameSite === "lax" || sameSite === "strict" || sameSite === "none")
            setCookie.sameSite = sameSite;
          break;
      }
      index = endIdx2 + 1;
    }
    return setCookie;
  }
  function endIndex(str, min, len) {
    let index = str.indexOf(";", min);
    return index === -1 ? len : index;
  }
  function eqIndex(str, min, max) {
    let index = str.indexOf("=", min);
    return index < max ? index : -1;
  }
  function valueSlice(str, min, max) {
    let start = min, end = max;
    do {
      let code = str.charCodeAt(start);
      if (code !== 32 && code !== 9)
        break;
    } while (++start < end);
    while (end > start) {
      let code = str.charCodeAt(end - 1);
      if (code !== 32 && code !== 9)
        break;
      end--;
    }
    return str.slice(start, end);
  }
  function decode(str) {
    if (str.indexOf("%") === -1)
      return str;
    try {
      return decodeURIComponent(str);
    } catch (e) {
      return str;
    }
  }
  function isDate(val) {
    return __toString.call(val) === "[object Date]";
  }
}), Y = (v, b) => {
  let A = b?.length ? {} : null;
  if (A)
    for (let Q of b)
      A[Q.part.charCodeAt(0)] = Q;
  return { part: v, store: null, inert: A, params: null, wildcardStore: null };
}, k = (v, b) => ({ ...v, part: b }), T = (v) => ({ name: v, store: null, inert: null });

class _ {
  config;
  root = {};
  history = [];
  deferred = [];
  constructor(v = {}) {
    if (this.config = v, v.lazy)
      this.find = this.lazyFind;
    if (v.onParam && !Array.isArray(v.onParam))
      this.config.onParam = [this.config.onParam];
  }
  static regex = { static: /:.+?(?=\/|$)/, params: /:.+?(?=\/|$)/g, optionalParams: /(\/:\w+\?)/g };
  lazyFind = (v, b) => {
    if (!this.config.lazy)
      return this.find;
    return this.build(), this.find(v, b);
  };
  build() {
    if (!this.config.lazy)
      return;
    for (let [v, b, A] of this.deferred)
      this.add(v, b, A, { lazy: !1, ignoreHistory: !0 });
    this.deferred = [], this.find = (v, b) => {
      let A = this.root[v];
      if (!A)
        return null;
      return $(b, b.length, A, 0, this.config.onParam);
    };
  }
  add(v, b, A, { ignoreError: Q = !1, ignoreHistory: O = !1, lazy: V = this.config.lazy } = {}) {
    if (V)
      return this.find = this.lazyFind, this.deferred.push([v, b, A]), A;
    if (typeof b !== "string")
      throw TypeError("Route path must be a string");
    if (b === "")
      b = "/";
    else if (b[0] !== "/")
      b = `/${b}`;
    let X = b[b.length - 1] === "*", J = b.match(_.regex.optionalParams);
    if (J) {
      let F = b.replaceAll("?", "");
      this.add(v, F, A, { ignoreError: Q, ignoreHistory: O, lazy: V });
      for (let B = 0;B < J.length; B++) {
        let D = b.replace(J[B], "");
        this.add(v, D, A, { ignoreError: !0, ignoreHistory: O, lazy: V });
      }
      return A;
    }
    if (J)
      b = b.replaceAll("?", "");
    if (this.history.find(([F, B, D]) => F === v && B === b))
      return A;
    if (X || J && b.charCodeAt(b.length - 1) === 63)
      b = b.slice(0, -1);
    if (!O)
      this.history.push([v, b, A]);
    let K = b.split(_.regex.static), G = b.match(_.regex.params) || [];
    if (K[K.length - 1] === "")
      K.pop();
    let q;
    if (!this.root[v])
      q = this.root[v] = Y("/");
    else
      q = this.root[v];
    let U = 0;
    for (let F = 0;F < K.length; ++F) {
      let B = K[F];
      if (F > 0) {
        let D = G[U++].slice(1);
        if (q.params === null)
          q.params = T(D);
        else if (q.params.name !== D)
          if (Q)
            return A;
          else
            throw Error(`Cannot create route "${b}" with parameter "${D}" because a route already exists with a different parameter name ("${q.params.name}") in the same location`);
        let S = q.params;
        if (S.inert === null) {
          q = S.inert = Y(B);
          continue;
        }
        q = S.inert;
      }
      for (let D = 0;; ) {
        if (D === B.length) {
          if (D < q.part.length) {
            let S = k(q, q.part.slice(D));
            Object.assign(q, Y(B, [S]));
          }
          break;
        }
        if (D === q.part.length) {
          if (q.inert === null)
            q.inert = {};
          let S = q.inert[B.charCodeAt(D)];
          if (S) {
            q = S, B = B.slice(D), D = 0;
            continue;
          }
          let Z = Y(B.slice(D));
          q.inert[B.charCodeAt(D)] = Z, q = Z;
          break;
        }
        if (B[D] !== q.part[D]) {
          let S = k(q, q.part.slice(D)), Z = Y(B.slice(D));
          Object.assign(q, Y(q.part.slice(0, D), [S, Z])), q = Z;
          break;
        }
        ++D;
      }
    }
    if (U < G.length) {
      let B = G[U].slice(1);
      if (q.params === null)
        q.params = T(B);
      else if (q.params.name !== B)
        if (Q)
          return A;
        else
          throw Error(`Cannot create route "${b}" with parameter "${B}" because a route already exists with a different parameter name ("${q.params.name}") in the same location`);
      if (q.params.store === null)
        q.params.store = A;
      return q.params.store;
    }
    if (X) {
      if (q.wildcardStore === null)
        q.wildcardStore = A;
      return q.wildcardStore;
    }
    if (q.store === null)
      q.store = A;
    return q.store;
  }
  find(v, b) {
    let A = this.root[v];
    if (!A)
      return null;
    return $(b, b.length, A, 0, this.config.onParam);
  }
}
var $ = (v, b, A, Q, O) => {
  let V = A.part, X = V.length, J = Q + X;
  if (X > 1) {
    if (J > b)
      return null;
    if (X < 15) {
      for (let K = 1, G = Q + 1;K < X; ++K, ++G)
        if (V.charCodeAt(K) !== v.charCodeAt(G))
          return null;
    } else if (v.slice(Q, J) !== V)
      return null;
  }
  if (J === b) {
    if (A.store !== null)
      return { store: A.store, params: {} };
    if (A.wildcardStore !== null)
      return { store: A.wildcardStore, params: { "*": "" } };
    return null;
  }
  if (A.inert !== null) {
    let K = A.inert[v.charCodeAt(J)];
    if (K !== void 0) {
      let G = $(v, b, K, J, O);
      if (G !== null)
        return G;
    }
  }
  if (A.params !== null) {
    let { store: K, name: G, inert: q } = A.params, U = v.indexOf("/", J);
    if (U !== J) {
      if (U === -1 || U >= b) {
        if (K !== null) {
          let F = {};
          if (F[G] = v.substring(J, b), O)
            for (let B = 0;B < O.length; B++) {
              let D = O[B](F[G], G);
              if (D !== void 0)
                F[G] = D;
            }
          return { store: K, params: F };
        }
      } else if (q !== null) {
        let F = $(v, b, q, U, O);
        if (F !== null) {
          if (F.params[G] = v.substring(J, U), O)
            for (let B = 0;B < O.length; B++) {
              let D = O[B](F.params[G], G);
              if (D !== void 0)
                F.params[G] = D;
            }
          return F;
        }
      }
    }
  }
  if (A.wildcardStore !== null)
    return { store: A.wildcardStore, params: { "*": v.substring(J, b) } };
  return null;
}, import_fast_decode_uri_component4 = __toESM2(require_fast_decode_uri_component(), 1), isBun = typeof Bun < "u", mime = { aac: "audio/aac", abw: "application/x-abiword", ai: "application/postscript", arc: "application/octet-stream", avi: "video/x-msvideo", azw: "application/vnd.amazon.ebook", bin: "application/octet-stream", bz: "application/x-bzip", bz2: "application/x-bzip2", csh: "application/x-csh", css: "text/css", csv: "text/csv", doc: "application/msword", dll: "application/octet-stream", eot: "application/vnd.ms-fontobject", epub: "application/epub+zip", gif: "image/gif", htm: "text/html", html: "text/html", ico: "image/x-icon", ics: "text/calendar", jar: "application/java-archive", jpeg: "image/jpeg", jpg: "image/jpeg", js: "application/javascript", json: "application/json", mid: "audio/midi", midi: "audio/midi", mp2: "audio/mpeg", mp3: "audio/mpeg", mp4: "video/mp4", mpa: "video/mpeg", mpe: "video/mpeg", mpeg: "video/mpeg", mpkg: "application/vnd.apple.installer+xml", odp: "application/vnd.oasis.opendocument.presentation", ods: "application/vnd.oasis.opendocument.spreadsheet", odt: "application/vnd.oasis.opendocument.text", oga: "audio/ogg", ogv: "video/ogg", ogx: "application/ogg", otf: "font/otf", png: "image/png", pdf: "application/pdf", ppt: "application/vnd.ms-powerpoint", rar: "application/x-rar-compressed", rtf: "application/rtf", sh: "application/x-sh", svg: "image/svg+xml", swf: "application/x-shockwave-flash", tar: "application/x-tar", tif: "image/tiff", tiff: "image/tiff", ts: "application/typescript", ttf: "font/ttf", txt: "text/plain", vsd: "application/vnd.visio", wav: "audio/x-wav", weba: "audio/webm", webm: "video/webm", webp: "image/webp", woff: "font/woff", woff2: "font/woff2", xhtml: "application/xhtml+xml", xls: "application/vnd.ms-excel", xlsx: "application/vnd.ms-excel", xlsx_OLD: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xml: "application/xml", xul: "application/vnd.mozilla.xul+xml", zip: "application/zip", "3gp": "video/3gpp", "3gp_DOES_NOT_CONTAIN_VIDEO": "audio/3gpp", "3gp2": "video/3gpp2", "3gp2_DOES_NOT_CONTAIN_VIDEO": "audio/3gpp2", "7z": "application/x-7z-compressed" }, getFileExtension = (path) => {
  let index = path.lastIndexOf(".");
  if (index === -1)
    return "";
  return path.slice(index + 1);
};
var createReadStream, stat;

class ElysiaFile {
  path;
  value;
  stats;
  constructor(path) {
    if (this.path = path, isBun)
      this.value = Bun.file(path);
    else {
      if (!createReadStream || !stat) {
        if (typeof window < "u") {
          console.warn("Browser environment does not support file");
          return;
        }
        let warnMissing = (name) => console.warn(Error(`[elysia] \`file\` require \`fs${name ? "." + name : ""}\` ${name?.includes(".") ? "module " : ""}which is not available in this environment`));
        if (typeof process > "u" || typeof process.getBuiltinModule !== "function") {
          warnMissing();
          return;
        }
        let fs = process.getBuiltinModule("fs");
        if (!fs) {
          warnMissing();
          return;
        }
        if (typeof fs.createReadStream !== "function") {
          warnMissing();
          return;
        }
        if (typeof fs.promises?.stat !== "function") {
          warnMissing();
          return;
        }
        createReadStream = fs.createReadStream, stat = fs.promises.stat;
      }
      this.value = (() => createReadStream(path))(), this.stats = stat(path);
    }
  }
  get type() {
    return mime[getFileExtension(this.path)] || "application/octet-stream";
  }
  get length() {
    if (isBun)
      return this.value.size;
    return this.stats?.then((x) => x.size) ?? 0;
  }
}
var hasHeaderShorthand = "toJSON" in /* @__PURE__ */ new Headers, replaceUrlPath = (url, pathname) => {
  let urlObject = new URL(url);
  return urlObject.pathname = pathname, urlObject.toString();
}, isClass = (v) => typeof v === "function" && /^\s*class\s+/.test(v.toString()) || v.toString && v.toString().startsWith("[object ") && v.toString() !== "[object Object]" || isNotEmpty(Object.getPrototypeOf(v)), isObject = (item) => item && typeof item === "object" && !Array.isArray(item), mergeDeep = (target, source, options) => {
  let skipKeys = options?.skipKeys, override = options?.override ?? !0, mergeArray = options?.mergeArray ?? !1;
  if (!isObject(target) || !isObject(source))
    return target;
  for (let [key, value] of Object.entries(source)) {
    if (skipKeys?.includes(key) || ["__proto__", "constructor", "prototype"].includes(key))
      continue;
    if (mergeArray && Array.isArray(value)) {
      target[key] = Array.isArray(target[key]) ? [...target[key], ...value] : target[key] = value;
      continue;
    }
    if (!isObject(value) || !(key in target) || isClass(value)) {
      if ((override || !(key in target)) && !Object.isFrozen(target))
        try {
          target[key] = value;
        } catch {}
      continue;
    }
    if (!Object.isFrozen(target[key]))
      try {
        target[key] = mergeDeep(target[key], value, { skipKeys, override, mergeArray });
      } catch {}
  }
  return target;
}, mergeCookie = (a, b) => {
  let v = mergeDeep(Object.assign({}, a), b, { skipKeys: ["properties"], mergeArray: !1 });
  if (v.properties)
    delete v.properties;
  return v;
}, mergeObjectArray = (a, b) => {
  if (!b)
    return a;
  let array = [], checksums = [];
  if (a) {
    if (!Array.isArray(a))
      a = [a];
    for (let item of a)
      if (array.push(item), item.checksum)
        checksums.push(item.checksum);
  }
  if (b) {
    if (!Array.isArray(b))
      b = [b];
    for (let item of b)
      if (!checksums.includes(item.checksum))
        array.push(item);
  }
  return array;
}, primitiveHooks = ["start", "request", "parse", "transform", "resolve", "beforeHandle", "afterHandle", "mapResponse", "afterResponse", "trace", "error", "stop", "body", "headers", "params", "query", "response", "type", "detail"], primitiveHookMap = primitiveHooks.reduce((acc, x) => (acc[x] = !0, acc), {}), isRecordNumber = (x) => typeof x === "object" && Object.keys(x).every((x2) => !isNaN(+x2)), mergeResponse = (a, b) => {
  if (isRecordNumber(a) && isRecordNumber(b))
    return Object.assign({}, a, b);
  else if (a && !isRecordNumber(a) && isRecordNumber(b))
    return Object.assign({ 200: a }, b);
  return b ?? a;
}, mergeSchemaValidator = (a, b) => {
  if (!a && !b)
    return { body: void 0, headers: void 0, params: void 0, query: void 0, cookie: void 0, response: void 0 };
  return { body: b?.body ?? a?.body, headers: b?.headers ?? a?.headers, params: b?.params ?? a?.params, query: b?.query ?? a?.query, cookie: b?.cookie ?? a?.cookie, response: mergeResponse(a?.response, b?.response) };
}, mergeHook = (a, b) => {
  if (!b)
    return a ?? {};
  if (!a)
    return b ?? {};
  if (!Object.values(b).find((x) => x !== void 0 && x !== null))
    return { ...a };
  let hook = { ...a, ...b, body: b.body ?? a.body, headers: b.headers ?? a.headers, params: b.params ?? a.params, query: b.query ?? a.query, cookie: b.cookie ?? a.cookie, response: mergeResponse(a.response, b.response), type: a.type || b.type, detail: mergeDeep(b.detail ?? {}, a.detail ?? {}), parse: mergeObjectArray(a.parse, b.parse), transform: mergeObjectArray(a.transform, b.transform), beforeHandle: mergeObjectArray(mergeObjectArray(fnToContainer(a.resolve, "resolve"), a.beforeHandle), mergeObjectArray(fnToContainer(b.resolve, "resolve"), b.beforeHandle)), afterHandle: mergeObjectArray(a.afterHandle, b.afterHandle), mapResponse: mergeObjectArray(a.mapResponse, b.mapResponse), afterResponse: mergeObjectArray(a.afterResponse, b.afterResponse), trace: mergeObjectArray(a.trace, b.trace), error: mergeObjectArray(a.error, b.error), standaloneSchema: a.standaloneSchema || b.standaloneSchema ? a.standaloneSchema && !b.standaloneSchema ? a.standaloneSchema : b.standaloneSchema && !a.standaloneSchema ? b.standaloneSchema : [...a.standaloneSchema ?? [], ...b.standaloneSchema ?? []] : void 0 };
  if (hook.resolve)
    delete hook.resolve;
  return hook;
}, lifeCycleToArray = (a) => {
  if (a.parse && !Array.isArray(a.parse))
    a.parse = [a.parse];
  if (a.transform && !Array.isArray(a.transform))
    a.transform = [a.transform];
  if (a.afterHandle && !Array.isArray(a.afterHandle))
    a.afterHandle = [a.afterHandle];
  if (a.mapResponse && !Array.isArray(a.mapResponse))
    a.mapResponse = [a.mapResponse];
  if (a.afterResponse && !Array.isArray(a.afterResponse))
    a.afterResponse = [a.afterResponse];
  if (a.trace && !Array.isArray(a.trace))
    a.trace = [a.trace];
  if (a.error && !Array.isArray(a.error))
    a.error = [a.error];
  let beforeHandle = [];
  if (a.resolve)
    beforeHandle = fnToContainer(Array.isArray(a.resolve) ? a.resolve : [a.resolve], "resolve"), delete a.resolve;
  if (a.beforeHandle)
    if (beforeHandle.length)
      beforeHandle = beforeHandle.concat(Array.isArray(a.beforeHandle) ? a.beforeHandle : [a.beforeHandle]);
    else
      beforeHandle = Array.isArray(a.beforeHandle) ? a.beforeHandle : [a.beforeHandle];
  if (beforeHandle.length)
    a.beforeHandle = beforeHandle;
  return a;
}, isBun2 = typeof Bun < "u", hasBunHash = isBun2 && typeof Bun.hash === "function", checksum = (s) => {
  let h = 9;
  for (let i = 0;i < s.length; )
    h = Math.imul(h ^ s.charCodeAt(i++), 387420489);
  return h = h ^ h >>> 9;
}, injectChecksum = (checksum2, x) => {
  if (!x)
    return;
  if (!Array.isArray(x)) {
    let fn = x;
    if (checksum2 && !fn.checksum)
      fn.checksum = checksum2;
    if (fn.scope === "scoped")
      fn.scope = "local";
    return fn;
  }
  let fns = [...x];
  for (let fn of fns) {
    if (checksum2 && !fn.checksum)
      fn.checksum = checksum2;
    if (fn.scope === "scoped")
      fn.scope = "local";
  }
  return fns;
}, mergeLifeCycle = (a, b, checksum2) => ({ start: mergeObjectArray(a.start, injectChecksum(checksum2, b?.start)), request: mergeObjectArray(a.request, injectChecksum(checksum2, b?.request)), parse: mergeObjectArray(a.parse, injectChecksum(checksum2, b?.parse)), transform: mergeObjectArray(a.transform, injectChecksum(checksum2, b?.transform)), beforeHandle: mergeObjectArray(mergeObjectArray(fnToContainer(a.resolve, "resolve"), a.beforeHandle), injectChecksum(checksum2, mergeObjectArray(fnToContainer(b?.resolve, "resolve"), b?.beforeHandle))), afterHandle: mergeObjectArray(a.afterHandle, injectChecksum(checksum2, b?.afterHandle)), mapResponse: mergeObjectArray(a.mapResponse, injectChecksum(checksum2, b?.mapResponse)), afterResponse: mergeObjectArray(a.afterResponse, injectChecksum(checksum2, b?.afterResponse)), trace: mergeObjectArray(a.trace, injectChecksum(checksum2, b?.trace)), error: mergeObjectArray(a.error, injectChecksum(checksum2, b?.error)), stop: mergeObjectArray(a.stop, injectChecksum(checksum2, b?.stop)) }), asHookType = (fn, inject, { skipIfHasType = !1 }) => {
  if (!fn)
    return fn;
  if (!Array.isArray(fn)) {
    if (skipIfHasType)
      fn.scope ??= inject;
    else
      fn.scope = inject;
    return fn;
  }
  for (let x of fn)
    if (skipIfHasType)
      x.scope ??= inject;
    else
      x.scope = inject;
  return fn;
}, filterGlobal = (fn) => {
  if (!fn)
    return fn;
  if (!Array.isArray(fn))
    switch (fn.scope) {
      case "global":
      case "scoped":
        return { ...fn };
      default:
        return { fn };
    }
  let array = [];
  for (let x of fn)
    switch (x.scope) {
      case "global":
      case "scoped":
        array.push({ ...x });
        break;
    }
  return array;
}, filterGlobalHook = (hook) => ({ ...hook, type: hook?.type, detail: hook?.detail, parse: filterGlobal(hook?.parse), transform: filterGlobal(hook?.transform), beforeHandle: filterGlobal(hook?.beforeHandle), afterHandle: filterGlobal(hook?.afterHandle), mapResponse: filterGlobal(hook?.mapResponse), afterResponse: filterGlobal(hook?.afterResponse), error: filterGlobal(hook?.error), trace: filterGlobal(hook?.trace) }), StatusMap = { Continue: 100, "Switching Protocols": 101, Processing: 102, "Early Hints": 103, OK: 200, Created: 201, Accepted: 202, "Non-Authoritative Information": 203, "No Content": 204, "Reset Content": 205, "Partial Content": 206, "Multi-Status": 207, "Already Reported": 208, "Multiple Choices": 300, "Moved Permanently": 301, Found: 302, "See Other": 303, "Not Modified": 304, "Temporary Redirect": 307, "Permanent Redirect": 308, "Bad Request": 400, Unauthorized: 401, "Payment Required": 402, Forbidden: 403, "Not Found": 404, "Method Not Allowed": 405, "Not Acceptable": 406, "Proxy Authentication Required": 407, "Request Timeout": 408, Conflict: 409, Gone: 410, "Length Required": 411, "Precondition Failed": 412, "Payload Too Large": 413, "URI Too Long": 414, "Unsupported Media Type": 415, "Range Not Satisfiable": 416, "Expectation Failed": 417, "I'm a teapot": 418, "Enhance Your Calm": 420, "Misdirected Request": 421, "Unprocessable Content": 422, Locked: 423, "Failed Dependency": 424, "Too Early": 425, "Upgrade Required": 426, "Precondition Required": 428, "Too Many Requests": 429, "Request Header Fields Too Large": 431, "Unavailable For Legal Reasons": 451, "Internal Server Error": 500, "Not Implemented": 501, "Bad Gateway": 502, "Service Unavailable": 503, "Gateway Timeout": 504, "HTTP Version Not Supported": 505, "Variant Also Negotiates": 506, "Insufficient Storage": 507, "Loop Detected": 508, "Not Extended": 510, "Network Authentication Required": 511 }, InvertedStatusMap = Object.fromEntries(Object.entries(StatusMap).map(([k2, v]) => [v, k2]));
function removeTrailingEquals(digest) {
  let trimmedDigest = digest;
  while (trimmedDigest.endsWith("="))
    trimmedDigest = trimmedDigest.slice(0, -1);
  return trimmedDigest;
}
var encoder = /* @__PURE__ */ new TextEncoder, signCookie = async (val, secret) => {
  if (typeof val === "object")
    val = JSON.stringify(val);
  else if (typeof val !== "string")
    val = val + "";
  if (secret === null)
    throw TypeError("Secret key must be provided.");
  let secretKey = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, !1, ["sign"]), hmacBuffer = await crypto.subtle.sign("HMAC", secretKey, encoder.encode(val));
  return val + "." + removeTrailingEquals(Buffer.from(hmacBuffer).toString("base64"));
}, unsignCookie = async (input, secret) => {
  if (typeof input !== "string")
    throw TypeError("Signed cookie string must be provided.");
  if (secret === null)
    throw TypeError("Secret key must be provided.");
  let tentativeValue = input.slice(0, input.lastIndexOf("."));
  return await signCookie(tentativeValue, secret) === input ? tentativeValue : !1;
}, insertStandaloneValidator = (hook, name, value) => {
  if (!hook.standaloneValidator?.length || !Array.isArray(hook.standaloneValidator)) {
    hook.standaloneValidator = [{ [name]: value }];
    return;
  }
  let last = hook.standaloneValidator[hook.standaloneValidator.length - 1];
  if (name in last)
    hook.standaloneValidator.push({ [name]: value });
  else
    last[name] = value;
}, parseNumericString = (message) => {
  if (typeof message === "number")
    return message;
  if (message.length < 16) {
    if (message.trim().length === 0)
      return null;
    let length = Number(message);
    if (Number.isNaN(length))
      return null;
    return length;
  }
  if (message.length === 16) {
    if (message.trim().length === 0)
      return null;
    let number = Number(message);
    if (Number.isNaN(number) || number.toString() !== message)
      return null;
    return number;
  }
  return null;
}, isNumericString = (message) => parseNumericString(message) !== null;

class PromiseGroup {
  onError;
  onFinally;
  root = null;
  promises = [];
  constructor(onError = console.error, onFinally = () => {}) {
    this.onError = onError, this.onFinally = onFinally;
  }
  get size() {
    return this.promises.length;
  }
  add(promise) {
    if (this.promises.push(promise), this.root ||= this.drain(), this.promises.length === 1)
      this.then(this.onFinally);
    return promise;
  }
  async drain() {
    while (this.promises.length > 0) {
      try {
        await this.promises[0];
      } catch (error) {
        this.onError(error);
      }
      this.promises.shift();
    }
    this.root = null;
  }
  then(onfulfilled, onrejected) {
    return (this.root ?? Promise.resolve()).then(onfulfilled, onrejected);
  }
}
var fnToContainer = (fn, subType) => {
  if (!fn)
    return fn;
  if (!Array.isArray(fn)) {
    if (typeof fn === "function" || typeof fn === "string")
      return subType ? { fn, subType } : { fn };
    else if ("fn" in fn)
      return fn;
  }
  let fns = [];
  for (let x of fn)
    if (typeof x === "function" || typeof x === "string")
      fns.push(subType ? { fn: x, subType } : { fn: x });
    else if ("fn" in x)
      fns.push(x);
  return fns;
}, localHookToLifeCycleStore = (a) => {
  if (a.start)
    a.start = fnToContainer(a.start);
  if (a.request)
    a.request = fnToContainer(a.request);
  if (a.parse)
    a.parse = fnToContainer(a.parse);
  if (a.transform)
    a.transform = fnToContainer(a.transform);
  if (a.beforeHandle)
    a.beforeHandle = fnToContainer(a.beforeHandle);
  if (a.afterHandle)
    a.afterHandle = fnToContainer(a.afterHandle);
  if (a.mapResponse)
    a.mapResponse = fnToContainer(a.mapResponse);
  if (a.afterResponse)
    a.afterResponse = fnToContainer(a.afterResponse);
  if (a.trace)
    a.trace = fnToContainer(a.trace);
  if (a.error)
    a.error = fnToContainer(a.error);
  if (a.stop)
    a.stop = fnToContainer(a.stop);
  return a;
}, lifeCycleToFn = (a) => {
  let lifecycle = Object.create(null);
  if (a.start?.map)
    lifecycle.start = a.start.map((x) => x.fn);
  if (a.request?.map)
    lifecycle.request = a.request.map((x) => x.fn);
  if (a.parse?.map)
    lifecycle.parse = a.parse.map((x) => x.fn);
  if (a.transform?.map)
    lifecycle.transform = a.transform.map((x) => x.fn);
  if (a.beforeHandle?.map)
    lifecycle.beforeHandle = a.beforeHandle.map((x) => x.fn);
  if (a.afterHandle?.map)
    lifecycle.afterHandle = a.afterHandle.map((x) => x.fn);
  if (a.mapResponse?.map)
    lifecycle.mapResponse = a.mapResponse.map((x) => x.fn);
  if (a.afterResponse?.map)
    lifecycle.afterResponse = a.afterResponse.map((x) => x.fn);
  if (a.error?.map)
    lifecycle.error = a.error.map((x) => x.fn);
  if (a.stop?.map)
    lifecycle.stop = a.stop.map((x) => x.fn);
  if (a.trace?.map)
    lifecycle.trace = a.trace.map((x) => x.fn);
  else
    lifecycle.trace = [];
  return lifecycle;
}, cloneInference = (inference) => ({ body: inference.body, cookie: inference.cookie, headers: inference.headers, query: inference.query, set: inference.set, server: inference.server, path: inference.path, route: inference.route, url: inference.url }), redirect = (url, status = 302) => Response.redirect(url, status), ELYSIA_FORM_DATA = Symbol("ElysiaFormData"), ELYSIA_REQUEST_ID = Symbol("ElysiaRequestId"), form = (items) => {
  let formData = new FormData;
  if (formData[ELYSIA_FORM_DATA] = {}, items)
    for (let [key, value] of Object.entries(items)) {
      if (Array.isArray(value)) {
        formData[ELYSIA_FORM_DATA][key] = [];
        for (let v of value) {
          if (value instanceof File)
            formData.append(key, value, value.name);
          else if (value instanceof ElysiaFile)
            formData.append(key, value.value, value.value?.name);
          else
            formData.append(key, value);
          formData[ELYSIA_FORM_DATA][key].push(value);
        }
        continue;
      }
      if (value instanceof File)
        formData.append(key, value, value.name);
      else if (value instanceof ElysiaFile)
        formData.append(key, value.value, value.value?.name);
      else
        formData.append(key, value);
      formData[ELYSIA_FORM_DATA][key] = value;
    }
  return formData;
}, randomId = typeof crypto > "u" ? () => {
  let result = "", characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", charactersLength = characters.length;
  for (let i = 0;i < 16; i++)
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
  return result;
} : () => {
  let uuid = crypto.randomUUID();
  return uuid.slice(0, 8) + uuid.slice(24, 32);
}, deduplicateChecksum = (array) => {
  if (!array.length)
    return [];
  let hashes = [];
  for (let i = 0;i < array.length; i++) {
    let item = array[i];
    if (item.checksum) {
      if (hashes.includes(item.checksum))
        array.splice(i, 1), i--;
      hashes.push(item.checksum);
    }
  }
  return array;
}, promoteEvent = (events, as = "scoped") => {
  if (!events)
    return;
  if (as === "scoped") {
    for (let event of events)
      if ("scope" in event && event.scope === "local")
        event.scope = "scoped";
    return;
  }
  for (let event of events)
    if ("scope" in event)
      event.scope = "global";
}, getLoosePath = (path) => {
  if (path.charCodeAt(path.length - 1) === 47)
    return path.slice(0, path.length - 1);
  return path + "/";
}, isNotEmpty = (obj) => {
  if (!obj)
    return !1;
  for (let _2 in obj)
    return !0;
  return !1;
}, encodePath = (path, { dynamic = !1 } = {}) => {
  let encoded = encodeURIComponent(path).replace(/%2F/g, "/");
  if (dynamic)
    encoded = encoded.replace(/%3A/g, ":").replace(/%3F/g, "?");
  return encoded;
}, supportPerMethodInlineHandler = (() => {
  if (typeof Bun > "u")
    return !0;
  if (Bun.semver?.satisfies?.(Bun.version, ">=1.2.14"))
    return !0;
  return !1;
})();
async function getResponseLength(response) {
  if (response.bodyUsed || !response.body)
    return 0;
  let length = 0, reader = response.body.getReader();
  while (!0) {
    let { done, value } = await reader.read();
    if (done)
      break;
    length += value.byteLength;
  }
  return length;
}
var emptySchema = { headers: !0, cookie: !0, query: !0, params: !0, body: !0, response: !0 }, env = typeof Bun < "u" ? Bun.env : typeof process < "u" ? process?.env : void 0, ERROR_CODE = Symbol("ElysiaErrorCode"), isProduction = (env?.NODE_ENV ?? env?.ENV) === "production", emptyHttpStatus = { 101: void 0, 204: void 0, 205: void 0, 304: void 0, 307: void 0, 308: void 0 };

class ElysiaCustomStatusResponse {
  code;
  response;
  constructor(code, response) {
    let res = response ?? (code in InvertedStatusMap ? InvertedStatusMap[code] : code);
    if (this.code = StatusMap[code] ?? code, code in emptyHttpStatus)
      this.response = void 0;
    else
      this.response = res;
  }
}
var status = (code, response) => new ElysiaCustomStatusResponse(code, response);
class NotFoundError extends Error {
  code = "NOT_FOUND";
  status = 404;
  constructor(message) {
    super(message ?? "NOT_FOUND");
  }
}

class ParseError extends Error {
  code = "PARSE";
  status = 400;
  constructor(cause) {
    super("Bad Request", { cause });
  }
}

class InvalidCookieSignature extends Error {
  key;
  code = "INVALID_COOKIE_SIGNATURE";
  status = 400;
  constructor(key, message) {
    super(message ?? `"${key}" has invalid cookie signature`);
    this.key = key;
  }
}
var mapValueError = (error) => {
  if (!error)
    return { summary: void 0 };
  let { message, path, value, type } = error;
  if (Array.isArray(path))
    path = path[0];
  let property = typeof path === "string" ? path.slice(1).replaceAll("/", ".") : "unknown", isRoot = path === "";
  switch (type) {
    case 42:
      return { ...error, summary: isRoot ? "Value should not be provided" : `Property '${property}' should not be provided` };
    case 45:
      return { ...error, summary: isRoot ? "Value is missing" : `Property '${property}' is missing` };
    case 50:
      let quoteIndex = message.indexOf("'"), format = message.slice(quoteIndex + 1, message.indexOf("'", quoteIndex + 1));
      return { ...error, summary: isRoot ? "Value should be an email" : `Property '${property}' should be ${format}` };
    case 54:
      return { ...error, summary: `${message.slice(0, 9).trim()} property '${property}' to be ${message.slice(8).trim()} but found: ${value}` };
    case 62:
      let union = error.schema.anyOf.map((x) => `'${x?.format ?? x.type}'`).join(", ");
      return { ...error, summary: isRoot ? `Value should be one of ${union}` : `Property '${property}' should be one of: ${union}` };
    default:
      return { summary: message, ...error };
  }
};

class InvalidFileType extends Error {
  property;
  expected;
  message;
  code = "INVALID_FILE_TYPE";
  status = 422;
  constructor(property, expected, message = `"${property}" has invalid file type`) {
    super(message);
    this.property = property, this.expected = expected, this.message = message, Object.setPrototypeOf(this, InvalidFileType.prototype);
  }
  toResponse(headers) {
    if (isProduction)
      return new Response(JSON.stringify({ type: "validation", on: "body" }), { status: 422, headers: { ...headers, "content-type": "application/json" } });
    return new Response(JSON.stringify({ type: "validation", on: "body", summary: "Invalid file type", message: this.message, property: this.property, expected: this.expected }), { status: 422, headers: { ...headers, "content-type": "application/json" } });
  }
}

class ValidationError extends Error {
  type;
  validator;
  value;
  allowUnsafeValidationDetails;
  code = "VALIDATION";
  status = 422;
  valueError;
  get messageValue() {
    return this.valueError;
  }
  expected;
  customError;
  constructor(type, validator, value, allowUnsafeValidationDetails = !1, errors) {
    let message = "", error, expected, customError;
    if (validator?.provider === "standard" || "~standard" in validator || validator.schema && "~standard" in validator.schema) {
      let standard = ("~standard" in validator ? validator : validator.schema)["~standard"];
      if (error = (errors ?? standard.validate(value).issues)?.[0], isProduction)
        message = JSON.stringify({ type: "validation", on: type, found: value });
      else
        message = JSON.stringify({ type: "validation", on: type, property: error.path?.[0] || "root", message: error?.message, summary: error?.problem, expected, found: value, errors }, null, 2);
      customError = error?.message;
    } else {
      if (value && typeof value === "object" && value instanceof ElysiaCustomStatusResponse)
        value = value.response;
      error = errors?.First() ?? ("Errors" in validator ? validator.Errors(value).First() : Errors(validator, value).First());
      let accessor = error?.path || "root", schema = validator?.schema ?? validator;
      if (!isProduction && !allowUnsafeValidationDetails)
        try {
          expected = Create2(schema);
        } catch (error2) {
          expected = { type: "Could not create expected value", message: error2?.message, error: error2 };
        }
      if (customError = error?.schema?.message || error?.schema?.error !== void 0 ? typeof error.schema.error === "function" ? error.schema.error(isProduction && !allowUnsafeValidationDetails ? { type: "validation", on: type, found: value } : { type: "validation", on: type, value, property: accessor, message: error?.message, summary: mapValueError(error).summary, found: value, expected, errors: "Errors" in validator ? [...validator.Errors(value)].map(mapValueError) : [...Errors(validator, value)].map(mapValueError) }, validator) : error.schema.error : void 0, customError !== void 0)
        message = typeof customError === "object" ? JSON.stringify(customError) : customError + "";
      else if (isProduction && !allowUnsafeValidationDetails)
        message = JSON.stringify({ type: "validation", on: type, found: value });
      else
        message = JSON.stringify({ type: "validation", on: type, property: accessor, message: error?.message, summary: mapValueError(error).summary, expected, found: value, errors: "Errors" in validator ? [...validator.Errors(value)].map(mapValueError) : [...Errors(validator, value)].map(mapValueError) }, null, 2);
    }
    super(message);
    this.type = type, this.validator = validator, this.value = value, this.allowUnsafeValidationDetails = allowUnsafeValidationDetails, this.valueError = error, this.expected = expected, this.customError = customError, Object.setPrototypeOf(this, ValidationError.prototype);
  }
  get all() {
    if (this.validator?.provider === "standard" || "~standard" in this.validator || "schema" in this.validator && this.validator.schema && "~standard" in this.validator.schema)
      return ("~standard" in this.validator ? this.validator : this.validator.schema)["~standard"].validate(this.value).issues?.map((issue) => ({ summary: issue.message, path: issue.path?.join(".") || "root", message: issue.message, value: this.value })) || [];
    return "Errors" in this.validator ? [...this.validator.Errors(this.value)].map(mapValueError) : [...Errors(this.validator, this.value)].map(mapValueError);
  }
  static simplifyModel(validator) {
    let model = "schema" in validator ? validator.schema : validator;
    try {
      return Create2(model);
    } catch {
      return model;
    }
  }
  get model() {
    if ("~standard" in this.validator)
      return this.validator;
    return ValidationError.simplifyModel(this.validator);
  }
  toResponse(headers) {
    return new Response(this.message, { status: 400, headers: { ...headers, "content-type": "application/json" } });
  }
  detail(message, allowUnsafeValidatorDetails = this.allowUnsafeValidationDetails) {
    if (!this.customError)
      return this.message;
    let value = this.value, expected = this.expected, errors = this.all;
    return isProduction && !allowUnsafeValidatorDetails ? { type: "validation", on: this.type, found: value, message } : { type: "validation", on: this.type, property: this.valueError?.path || "root", message, summary: mapValueError(this.valueError).summary, found: value, expected, errors };
  }
}
var tryParse = (v, schema) => {
  try {
    return JSON.parse(v);
  } catch {
    throw new ValidationError("property", schema, v);
  }
};
function createType(kind, func) {
  if (!Has2(kind))
    Set3(kind, func);
  return (options = {}) => Unsafe({ ...options, [Kind]: kind });
}
var compile = (schema) => {
  try {
    let compiler = TypeCompiler.Compile(schema);
    return compiler.Create = () => Create2(schema), compiler.Error = (v) => new ValidationError("property", schema, v, compiler.Errors(v)), compiler;
  } catch {
    return { Check: (v) => Check(schema, v), CheckThrow: (v) => {
      if (!Check(schema, v))
        throw new ValidationError("property", schema, v, Errors(schema, v));
    }, Decode: (v) => Decode(schema, v), Create: () => Create2(schema), Error: (v) => new ValidationError("property", schema, v, Errors(schema, v)) };
  }
}, parseFileUnit = (size) => {
  if (typeof size === "string")
    switch (size.slice(-1)) {
      case "k":
        return +size.slice(0, size.length - 1) * 1024;
      case "m":
        return +size.slice(0, size.length - 1) * 1048576;
      default:
        return +size;
    }
  return size;
}, checkFileExtension = (type, extension) => {
  if (type.startsWith(extension))
    return !0;
  return extension.charCodeAt(extension.length - 1) === 42 && extension.charCodeAt(extension.length - 2) === 47 && type.startsWith(extension.slice(0, -1));
}, _fileTypeFromBlobWarn = !1, warnIfFileTypeIsNotInstalled = () => {
  if (!_fileTypeFromBlobWarn)
    console.warn("[Elysia] Attempt to validate file type without 'file-type'. This may lead to security risks. We recommend installing 'file-type' to properly validate file extension."), _fileTypeFromBlobWarn = !0;
}, loadFileType = async () => Promise.resolve().then(() => (init_file_type(), {})).then((x) => (_fileTypeFromBlob = fileTypeFromBlob, _fileTypeFromBlob)).catch(warnIfFileTypeIsNotInstalled), _fileTypeFromBlob, fileTypeFromBlob2 = (file2) => {
  if (_fileTypeFromBlob)
    return _fileTypeFromBlob(file2);
  return loadFileType().then((mod) => {
    if (mod)
      return mod(file2);
  });
}, fileType = async (file2, extension, name = file2?.name ?? "") => {
  if (Array.isArray(file2))
    return await Promise.all(file2.map((f) => fileType(f, extension, name))), !0;
  if (!file2)
    return !1;
  let result = await fileTypeFromBlob2(file2);
  if (!result)
    throw new InvalidFileType(name, extension);
  if (typeof extension === "string") {
    if (!checkFileExtension(result.mime, extension))
      throw new InvalidFileType(name, extension);
  }
  for (let i = 0;i < extension.length; i++)
    if (checkFileExtension(result.mime, extension[i]))
      return !0;
  throw new InvalidFileType(name, extension);
}, validateFile = (options, value) => {
  if (value instanceof ElysiaFile)
    return !0;
  if (!(value instanceof Blob))
    return !1;
  if (options.minSize && value.size < parseFileUnit(options.minSize))
    return !1;
  if (options.maxSize && value.size > parseFileUnit(options.maxSize))
    return !1;
  if (options.extension) {
    if (typeof options.extension === "string")
      return checkFileExtension(value.type, options.extension);
    for (let i = 0;i < options.extension.length; i++)
      if (checkFileExtension(value.type, options.extension[i]))
        return !0;
    return !1;
  }
  return !0;
};
var fullFormats = { date, time: getTime(!0), "date-time": getDateTime(!0), "iso-time": getTime(!1), "iso-date-time": getDateTime(!1), duration: /^P(?!$)((\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?|(\d+W)?)$/, uri, "uri-reference": /^(?:[a-z][a-z0-9+\-.]*:)?(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'"()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?(?:\?(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i, "uri-template": /^(?:(?:[^\x00-\x20"'<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?)*\})*$/i, url: /^(?:https?|ftp):\/\/(?:\S+(?::\S*)?@)?(?:(?!(?:10|127)(?:\.\d{1,3}){3})(?!(?:169\.254|192\.168)(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)(?:\.(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)*(?:\.(?:[a-z\u{00a1}-\u{ffff}]{2,})))(?::\d{2,5})?(?:\/[^\s]*)?$/iu, email: /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i, hostname: /^(?=.{1,253}\.?$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[-0-9a-z]{0,61}[0-9a-z])?)*\.?$/i, ipv4: /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/, ipv6: /^((([0-9a-f]{1,4}:){7}([0-9a-f]{1,4}|:))|(([0-9a-f]{1,4}:){6}(:[0-9a-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){5}(((:[0-9a-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){4}(((:[0-9a-f]{1,4}){1,3})|((:[0-9a-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){3}(((:[0-9a-f]{1,4}){1,4})|((:[0-9a-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){2}(((:[0-9a-f]{1,4}){1,5})|((:[0-9a-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){1}(((:[0-9a-f]{1,4}){1,6})|((:[0-9a-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9a-f]{1,4}){1,7})|((:[0-9a-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))$/i, regex, uuid: /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i, "json-pointer": /^(?:\/(?:[^~/]|~0|~1)*)*$/, "json-pointer-uri-fragment": /^#(?:\/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$/i, "relative-json-pointer": /^(?:0|[1-9][0-9]*)(?:#|(?:\/(?:[^~/]|~0|~1)*)*)$/, byte, int32: { type: "number", validate: validateInt32 }, int64: { type: "number", validate: validateInt64 }, float: { type: "number", validate: validateNumber }, double: { type: "number", validate: validateNumber }, password: !0, binary: !0 };
function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}
var DATE = /^(\d\d\d\d)-(\d\d)-(\d\d)$/, DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function date(str) {
  let matches = DATE.exec(str);
  if (!matches)
    return !1;
  let year = +matches[1], month = +matches[2], day = +matches[3];
  return month >= 1 && month <= 12 && day >= 1 && day <= (month === 2 && isLeapYear(year) ? 29 : DAYS[month]);
}
var TIME = /^(\d\d):(\d\d):(\d\d(?:\.\d+)?)(z|([+-])(\d\d)(?::?(\d\d))?)?$/i;
function getTime(strictTimeZone) {
  return function(str) {
    let matches = TIME.exec(str);
    if (!matches)
      return !1;
    let hr = +matches[1], min = +matches[2], sec = +matches[3], tz = matches[4], tzSign = matches[5] === "-" ? -1 : 1, tzH = +(matches[6] || 0), tzM = +(matches[7] || 0);
    if (tzH > 23 || tzM > 59 || strictTimeZone && !tz)
      return !1;
    if (hr <= 23 && min <= 59 && sec < 60)
      return !0;
    let utcMin = min - tzM * tzSign, utcHr = hr - tzH * tzSign - (utcMin < 0 ? 1 : 0);
    return (utcHr === 23 || utcHr === -1) && (utcMin === 59 || utcMin === -1) && sec < 61;
  };
}
var parseDateTimeEmptySpace = (str) => {
  if (str.charCodeAt(str.length - 6) === 32)
    return str.slice(0, -6) + "+" + str.slice(-5);
  return str;
}, DATE_TIME_SEPARATOR = /t|\s/i;
function getDateTime(strictTimeZone) {
  let time = getTime(strictTimeZone);
  return function(str) {
    let dateTime = str.split(DATE_TIME_SEPARATOR);
    return dateTime.length === 2 && date(dateTime[0]) && time(dateTime[1]);
  };
}
var NOT_URI_FRAGMENT = /\/|:/, URI = /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
function uri(str) {
  return NOT_URI_FRAGMENT.test(str) && URI.test(str);
}
var BYTE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/gm;
function byte(str) {
  return BYTE.lastIndex = 0, BYTE.test(str);
}
var MIN_INT32 = -2147483648, MAX_INT32 = 2147483647;
function validateInt32(value) {
  return Number.isInteger(value) && value <= MAX_INT32 && value >= MIN_INT32;
}
function validateInt64(value) {
  return Number.isInteger(value);
}
function validateNumber() {
  return !0;
}
var Z_ANCHOR = /[^\\]\\Z/;
function regex(str) {
  if (Z_ANCHOR.test(str))
    return !1;
  try {
    return new RegExp(str), !0;
  } catch (e) {
    return !1;
  }
}
var isISO8601 = /(\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d:[0-5]\d\.\d+([+-][0-2]\d:[0-5]\d|Z))|(\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d:[0-5]\d([+-][0-2]\d:[0-5]\d|Z))|(\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d([+-][0-2]\d:[0-5]\d|Z))/, isFormalDate = /(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)\s(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s\d{2}\s\d{4}\s\d{2}:\d{2}:\d{2}\sGMT(?:\+|-)\d{4}\s\([^)]+\)/, isShortenDate = /^(?:(?:(?:(?:0?[1-9]|[12][0-9]|3[01])[/\s-](?:0?[1-9]|1[0-2])[/\s-](?:19|20)\d{2})|(?:(?:19|20)\d{2}[/\s-](?:0?[1-9]|1[0-2])[/\s-](?:0?[1-9]|[12][0-9]|3[01]))))(?:\s(?:1[012]|0?[1-9]):[0-5][0-9](?::[0-5][0-9])?(?:\s[AP]M)?)?$/, _validateDate = fullFormats.date, _validateDateTime = fullFormats["date-time"];
if (!Has("date"))
  Set2("date", (value) => {
    let temp = parseDateTimeEmptySpace(value).replace(/"/g, "");
    if (isISO8601.test(temp) || isFormalDate.test(temp) || isShortenDate.test(temp) || _validateDate(temp)) {
      let date2 = new Date(temp);
      if (!Number.isNaN(date2.getTime()))
        return !0;
    }
    return !1;
  });
if (!Has("date-time"))
  Set2("date-time", (value) => {
    let temp = value.replace(/"/g, "");
    if (isISO8601.test(temp) || isFormalDate.test(temp) || isShortenDate.test(temp) || _validateDateTime(temp)) {
      let date2 = new Date(temp);
      if (!Number.isNaN(date2.getTime()))
        return !0;
    }
    return !1;
  });
Object.entries(fullFormats).forEach((formatEntry) => {
  let [formatName, formatValue] = formatEntry;
  if (!Has(formatName)) {
    if (formatValue instanceof RegExp)
      Set2(formatName, (value) => formatValue.test(value));
    else if (typeof formatValue === "function")
      Set2(formatName, formatValue);
  }
});
if (!Has("numeric"))
  Set2("numeric", (value) => !!value && !isNaN(+value));
if (!Has("integer"))
  Set2("integer", (value) => !!value && Number.isInteger(+value));
if (!Has("boolean"))
  Set2("boolean", (value) => value === "true" || value === "false");
if (!Has("ObjectString"))
  Set2("ObjectString", (value) => {
    let start = value.charCodeAt(0);
    if (start === 9 || start === 10 || start === 32)
      start = value.trimStart().charCodeAt(0);
    if (start !== 123 && start !== 91)
      return !1;
    try {
      return JSON.parse(value), !0;
    } catch {
      return !1;
    }
  });
if (!Has("ArrayString"))
  Set2("ArrayString", (value) => {
    let start = value.charCodeAt(0);
    if (start === 9 || start === 10 || start === 32)
      start = value.trimStart().charCodeAt(0);
    if (start !== 123 && start !== 91)
      return !1;
    try {
      return JSON.parse(value), !0;
    } catch {
      return !1;
    }
  });
var t = Object.assign({}, Type);
createType("UnionEnum", (schema, value) => (typeof value === "number" || typeof value === "string" || value === null) && schema.enum.includes(value));
createType("ArrayBuffer", (schema, value) => value instanceof ArrayBuffer);
var internalFiles = createType("Files", (options, value) => {
  if (options.minItems && options.minItems > 1 && !Array.isArray(value))
    return !1;
  if (!Array.isArray(value))
    return validateFile(options, value);
  if (options.minItems && value.length < options.minItems)
    return !1;
  if (options.maxItems && value.length > options.maxItems)
    return !1;
  for (let i = 0;i < value.length; i++)
    if (!validateFile(options, value[i]))
      return !1;
  return !0;
}), internalFormData = createType("ElysiaForm", ({ compiler, ...schema }, value) => {
  if (!(value instanceof FormData))
    return !1;
  if (compiler) {
    if (!(ELYSIA_FORM_DATA in value))
      throw new ValidationError("property", schema, value);
    if (!compiler.Check(value[ELYSIA_FORM_DATA]))
      throw compiler.Error(value[ELYSIA_FORM_DATA]);
  }
  return !0;
}), ElysiaType = { String: (property) => Type.String(property), Numeric: (property) => {
  let schema = Type.Number(property), compiler = compile(schema);
  return t.Transform(t.Union([t.String({ format: "numeric", default: 0 }), t.Number(property)], property)).Decode((value) => {
    let number = +value;
    if (isNaN(number))
      return value;
    if (property && !compiler.Check(number))
      throw compiler.Error(number);
    return number;
  }).Encode((value) => value);
}, NumericEnum(item, property) {
  let schema = Type.Enum(item, property), compiler = compile(schema);
  return t.Transform(t.Union([t.String({ format: "numeric" }), t.Number()], property)).Decode((value) => {
    let number = +value;
    if (isNaN(number))
      throw compiler.Error(number);
    if (!compiler.Check(number))
      throw compiler.Error(number);
    return number;
  }).Encode((value) => value);
}, Integer: (property) => {
  let schema = Type.Integer(property), compiler = compile(schema);
  return t.Transform(t.Union([t.String({ format: "integer", default: 0 }), Type.Integer(property)], property)).Decode((value) => {
    let number = +value;
    if (!compiler.Check(number))
      throw compiler.Error(number);
    return number;
  }).Encode((value) => value);
}, Date: (property) => {
  let schema = Type.Date(property), compiler = compile(schema), _default = property?.default ? new Date(property.default) : void 0;
  return t.Transform(t.Union([Type.Date(property), t.String({ format: "date-time", default: _default?.toISOString() }), t.String({ format: "date", default: _default?.toISOString() }), t.Number({ default: _default?.getTime() })], property)).Decode((value) => {
    if (typeof value === "number") {
      let date3 = new Date(value);
      if (!compiler.Check(date3))
        throw compiler.Error(date3);
      return date3;
    }
    if (value instanceof Date)
      return value;
    let date2 = new Date(parseDateTimeEmptySpace(value));
    if (!date2 || isNaN(date2.getTime()))
      throw new ValidationError("property", schema, date2);
    if (!compiler.Check(date2))
      throw compiler.Error(date2);
    return date2;
  }).Encode((value) => {
    if (value instanceof Date)
      return value.toISOString();
    if (typeof value === "string") {
      if (isNaN(new Date(parseDateTimeEmptySpace(value)).getTime()))
        throw new ValidationError("property", schema, value);
      return value;
    }
    if (!compiler.Check(value))
      throw compiler.Error(value);
    return value;
  });
}, BooleanString: (property) => {
  let schema = Type.Boolean(property), compiler = compile(schema);
  return t.Transform(t.Union([t.Boolean(property), t.String({ format: "boolean", default: !1 })], property)).Decode((value) => {
    if (typeof value === "string")
      return value === "true";
    if (value !== void 0 && !compiler.Check(value))
      throw compiler.Error(value);
    return value;
  }).Encode((value) => value);
}, ObjectString: (properties, options) => {
  let schema = t.Object(properties, options), compiler = compile(schema);
  return t.Transform(t.Union([t.String({ format: "ObjectString", default: "{}" }), schema], { elysiaMeta: "ObjectString" })).Decode((value) => {
    if (typeof value === "string") {
      if (value.charCodeAt(0) !== 123)
        throw new ValidationError("property", schema, value);
      if (!compiler.Check(value = tryParse(value, schema)))
        throw compiler.Error(value);
      return compiler.Decode(value);
    }
    return value;
  }).Encode((value) => {
    let original;
    if (typeof value === "string")
      value = tryParse(original = value, schema);
    if (!compiler.Check(value))
      throw compiler.Error(value);
    return original ?? JSON.stringify(value);
  });
}, ArrayString: (children = t.String(), options) => {
  let schema = t.Array(children, options), compiler = compile(schema), decode = (value, isProperty = !1) => {
    if (value.charCodeAt(0) === 91) {
      if (!compiler.Check(value = tryParse(value, schema)))
        throw compiler.Error(value);
      return compiler.Decode(value);
    }
    if (isProperty)
      return value;
    throw new ValidationError("property", schema, value);
  };
  return t.Transform(t.Union([t.String({ format: "ArrayString", default: options?.default }), schema])).Decode((value) => {
    if (Array.isArray(value)) {
      let values = [];
      for (let i = 0;i < value.length; i++) {
        let v = value[i];
        if (typeof v === "string") {
          let t2 = decode(v, !0);
          if (Array.isArray(t2))
            values = values.concat(t2);
          else
            values.push(t2);
          continue;
        }
        values.push(v);
      }
      return values;
    }
    if (typeof value === "string")
      return decode(value);
    return value;
  }).Encode((value) => {
    let original;
    if (typeof value === "string")
      value = tryParse(original = value, schema);
    if (!compiler.Check(value))
      throw new ValidationError("property", schema, value);
    return original ?? JSON.stringify(value);
  });
}, ArrayQuery: (children = t.String(), options) => {
  let schema = t.Array(children, options), compiler = compile(schema), decode = (value) => {
    if (value.indexOf(",") !== -1)
      return compiler.Decode(value.split(","));
    return [value];
  };
  return t.Transform(t.Union([t.String({ default: options?.default }), schema], { elysiaMeta: "ArrayQuery" })).Decode((value) => {
    if (Array.isArray(value)) {
      let values = [];
      for (let i = 0;i < value.length; i++) {
        let v = value[i];
        if (typeof v === "string") {
          let t2 = decode(v);
          if (Array.isArray(t2))
            values = values.concat(t2);
          else
            values.push(t2);
          continue;
        }
        values.push(v);
      }
      return values;
    }
    if (typeof value === "string")
      return decode(value);
    return value;
  }).Encode((value) => {
    let original;
    if (typeof value === "string")
      value = tryParse(original = value, schema);
    if (!compiler.Check(value))
      throw new ValidationError("property", schema, value);
    return original ?? JSON.stringify(value);
  });
}, File: createType("File", validateFile), Files: (options = {}) => t.Transform(internalFiles(options)).Decode((value) => {
  if (Array.isArray(value))
    return value;
  return [value];
}).Encode((value) => value), Nullable: (schema, options) => t.Union([schema, t.Null()], { ...options, nullable: !0 }), MaybeEmpty: (schema, options) => t.Union([schema, t.Null(), t.Undefined()], options), Cookie: (properties, { domain, expires, httpOnly, maxAge, path, priority, sameSite, secure, secrets, sign, ...options } = {}) => {
  let v = t.Object(properties, options);
  return v.config = { domain, expires, httpOnly, maxAge, path, priority, sameSite, secure, secrets, sign }, v;
}, UnionEnum: (values, options = {}) => {
  let type = values.every((value) => typeof value === "string") ? { type: "string" } : values.every((value) => typeof value === "number") ? { type: "number" } : values.every((value) => value === null) ? { type: "null" } : {};
  if (values.some((x) => typeof x === "object" && x !== null))
    throw Error("This type does not support objects or arrays");
  return { default: values[0], ...options, [Kind]: "UnionEnum", ...type, enum: values };
}, NoValidate: (v, enabled = !0) => (v.noValidate = enabled, v), Form: (v, options = {}) => {
  let schema = t.Object(v, { default: form({}), ...options }), compiler = compile(schema);
  return t.Union([schema, internalFormData({ compiler })]);
}, ArrayBuffer(options = {}) {
  return { default: [1, 2, 3], ...options, [Kind]: "ArrayBuffer" };
}, Uint8Array: (options) => {
  let schema = Type.Uint8Array(options), compiler = compile(schema);
  return t.Transform(t.Union([t.ArrayBuffer(), Type.Uint8Array(options)])).Decode((value) => {
    if (value instanceof ArrayBuffer) {
      if (!compiler.Check(value = new Uint8Array(value)))
        throw compiler.Error(value);
      return value;
    }
    return value;
  }).Encode((value) => value);
} };
t.BooleanString = ElysiaType.BooleanString;
t.ObjectString = ElysiaType.ObjectString;
t.ArrayString = ElysiaType.ArrayString;
t.ArrayQuery = ElysiaType.ArrayQuery;
t.Numeric = ElysiaType.Numeric;
t.NumericEnum = ElysiaType.NumericEnum;
t.Integer = ElysiaType.Integer;
t.File = (arg) => {
  if (arg?.type)
    loadFileType();
  return ElysiaType.File({ default: "File", ...arg, extension: arg?.type, type: "string", format: "binary" });
};
t.Files = (arg) => {
  if (arg?.type)
    loadFileType();
  return ElysiaType.Files({ ...arg, elysiaMeta: "Files", default: "Files", extension: arg?.type, type: "array", items: { ...arg, default: "Files", type: "string", format: "binary" } });
};
t.Nullable = ElysiaType.Nullable;
t.MaybeEmpty = ElysiaType.MaybeEmpty;
t.Cookie = ElysiaType.Cookie;
t.Date = ElysiaType.Date;
t.UnionEnum = ElysiaType.UnionEnum;
t.NoValidate = ElysiaType.NoValidate;
t.Form = ElysiaType.Form;
t.ArrayBuffer = ElysiaType.ArrayBuffer;
t.Uint8Array = ElysiaType.Uint8Array;
var import_cookie = __toESM2(require_dist(), 1), import_fast_decode_uri_component = __toESM2(require_fast_decode_uri_component(), 1), hashString = (str) => {
  let hash = 2166136261, len = str.length;
  for (let i = 0;i < len; i++)
    hash ^= str.charCodeAt(i), hash = Math.imul(hash, 16777619);
  return hash >>> 0;
};

class Cookie {
  name;
  jar;
  initial;
  valueHash;
  constructor(name, jar, initial = {}) {
    this.name = name, this.jar = jar, this.initial = initial;
  }
  get cookie() {
    return this.jar[this.name] ?? this.initial;
  }
  set cookie(jar) {
    if (!(this.name in this.jar))
      this.jar[this.name] = this.initial;
    this.jar[this.name] = jar, this.valueHash = void 0;
  }
  get setCookie() {
    if (!(this.name in this.jar))
      this.jar[this.name] = this.initial;
    return this.jar[this.name];
  }
  set setCookie(jar) {
    this.cookie = jar;
  }
  get value() {
    return this.cookie.value;
  }
  set value(value) {
    let current = this.cookie.value;
    if (current === value)
      return;
    if (typeof current === "object" && current !== null && typeof value === "object" && value !== null)
      try {
        let valueStr = JSON.stringify(value), newHash = hashString(valueStr);
        if (this.valueHash !== void 0 && this.valueHash !== newHash)
          this.valueHash = newHash;
        else {
          if (JSON.stringify(current) === valueStr) {
            this.valueHash = newHash;
            return;
          }
          this.valueHash = newHash;
        }
      } catch {}
    if (!(this.name in this.jar))
      this.jar[this.name] = { ...this.initial };
    this.jar[this.name].value = value;
  }
  get expires() {
    return this.cookie.expires;
  }
  set expires(expires) {
    this.setCookie.expires = expires;
  }
  get maxAge() {
    return this.cookie.maxAge;
  }
  set maxAge(maxAge) {
    this.setCookie.maxAge = maxAge;
  }
  get domain() {
    return this.cookie.domain;
  }
  set domain(domain) {
    this.setCookie.domain = domain;
  }
  get path() {
    return this.cookie.path;
  }
  set path(path) {
    this.setCookie.path = path;
  }
  get secure() {
    return this.cookie.secure;
  }
  set secure(secure) {
    this.setCookie.secure = secure;
  }
  get httpOnly() {
    return this.cookie.httpOnly;
  }
  set httpOnly(httpOnly) {
    this.setCookie.httpOnly = httpOnly;
  }
  get sameSite() {
    return this.cookie.sameSite;
  }
  set sameSite(sameSite) {
    this.setCookie.sameSite = sameSite;
  }
  get priority() {
    return this.cookie.priority;
  }
  set priority(priority) {
    this.setCookie.priority = priority;
  }
  get partitioned() {
    return this.cookie.partitioned;
  }
  set partitioned(partitioned) {
    this.setCookie.partitioned = partitioned;
  }
  get secrets() {
    return this.cookie.secrets;
  }
  set secrets(secrets) {
    this.setCookie.secrets = secrets;
  }
  update(config) {
    return this.setCookie = Object.assign(this.cookie, typeof config === "function" ? config(this.cookie) : config), this;
  }
  set(config) {
    return this.setCookie = Object.assign({ ...this.initial, value: this.value }, typeof config === "function" ? config(this.cookie) : config), this;
  }
  remove() {
    if (this.value === void 0)
      return;
    return this.set({ expires: /* @__PURE__ */ new Date(0), maxAge: 0, value: "" }), this;
  }
  toString() {
    return typeof this.value === "object" ? JSON.stringify(this.value) : this.value?.toString() ?? "";
  }
}
var createCookieJar = (set2, store, initial) => {
  if (!set2.cookie)
    set2.cookie = {};
  return new Proxy(store, { get(_2, key) {
    if (key in store)
      return new Cookie(key, set2.cookie, Object.assign({}, initial ?? {}, store[key]));
    return new Cookie(key, set2.cookie, Object.assign({}, initial));
  } });
}, parseCookie = async (set2, cookieString, { secrets, sign, ...initial } = {}) => {
  if (!cookieString)
    return createCookieJar(set2, {}, initial);
  let isStringKey = typeof secrets === "string";
  if (sign && sign !== !0 && !Array.isArray(sign))
    sign = [sign];
  let jar = {}, cookies = import_cookie.parse(cookieString);
  for (let [name, v] of Object.entries(cookies)) {
    if (v === void 0)
      continue;
    let value = import_fast_decode_uri_component.default(v);
    if (value) {
      let starts = value.charCodeAt(0), ends = value.charCodeAt(value.length - 1);
      if (starts === 123 && ends === 125 || starts === 91 && ends === 93)
        try {
          value = JSON.parse(value);
        } catch {}
    }
    if (sign === !0 || sign?.includes(name)) {
      if (!secrets)
        throw Error("No secret is provided to cookie plugin");
      if (isStringKey) {
        let temp = await unsignCookie(value, secrets);
        if (temp === !1)
          throw new InvalidCookieSignature(name);
        value = temp;
      } else {
        let decoded = !0;
        for (let i = 0;i < secrets.length; i++) {
          let temp = await unsignCookie(value, secrets[i]);
          if (temp !== !1) {
            decoded = !0, value = temp;
            break;
          }
        }
        if (!decoded)
          throw new InvalidCookieSignature(name);
      }
    }
    jar[name] = { value };
  }
  return createCookieJar(set2, jar, initial);
}, serializeCookie = (cookies) => {
  if (!cookies || !isNotEmpty(cookies))
    return;
  let set2 = [];
  for (let [key, property] of Object.entries(cookies)) {
    if (!key || !property)
      continue;
    let value = property.value;
    if (value === void 0 || value === null)
      continue;
    set2.push(import_cookie.serialize(key, typeof value === "object" ? JSON.stringify(value) : value + "", property));
  }
  if (set2.length === 0)
    return;
  if (set2.length === 1)
    return set2[0];
  return set2;
}, env2 = isBun ? Bun.env : typeof process < "u" && process?.env ? process.env : {}, handleFile = (response, set2) => {
  if (!isBun && response instanceof Promise)
    return response.then((res) => handleFile(res, set2));
  let size = response.size, immutable = set2 && (set2.status === 206 || set2.status === 304 || set2.status === 412 || set2.status === 416), defaultHeader = immutable ? {} : { "accept-ranges": "bytes", "content-range": size ? `bytes 0-${size - 1}/${size}` : void 0 };
  if (!set2 && !size)
    return new Response(response);
  if (!set2)
    return new Response(response, { headers: defaultHeader });
  if (set2.headers instanceof Headers) {
    for (let key of Object.keys(defaultHeader))
      if (key in set2.headers)
        set2.headers.append(key, defaultHeader[key]);
    if (immutable)
      set2.headers.delete("content-length"), set2.headers.delete("accept-ranges");
    return new Response(response, set2);
  }
  if (isNotEmpty(set2.headers))
    return new Response(response, { status: set2.status, headers: Object.assign(defaultHeader, set2.headers) });
  return new Response(response, { status: set2.status, headers: defaultHeader });
}, parseSetCookies = (headers, setCookie) => {
  if (!headers)
    return headers;
  headers.delete("set-cookie");
  for (let i = 0;i < setCookie.length; i++) {
    let index = setCookie[i].indexOf("=");
    headers.append("set-cookie", `${setCookie[i].slice(0, index)}=${setCookie[i].slice(index + 1) || ""}`);
  }
  return headers;
}, responseToSetHeaders = (response, set2) => {
  if (set2?.headers) {
    if (response) {
      if (hasHeaderShorthand)
        Object.assign(set2.headers, response.headers.toJSON());
      else
        for (let [key, value] of response.headers.entries())
          if (key in set2.headers)
            set2.headers[key] = value;
    }
    if (set2.status === 200)
      set2.status = response.status;
    if (set2.headers["content-encoding"])
      delete set2.headers["content-encoding"];
    return set2;
  }
  if (!response)
    return { headers: {}, status: set2?.status ?? 200 };
  if (hasHeaderShorthand) {
    if (set2 = { headers: response.headers.toJSON(), status: set2?.status ?? 200 }, set2.headers["content-encoding"])
      delete set2.headers["content-encoding"];
    return set2;
  }
  set2 = { headers: {}, status: set2?.status ?? 200 };
  for (let [key, value] of response.headers.entries()) {
    if (key === "content-encoding")
      continue;
    if (key in set2.headers)
      set2.headers[key] = value;
  }
  return set2;
}, allowRapidStream = env2.ELYSIA_RAPID_STREAM === "true", createStreamHandler = ({ mapResponse, mapCompactResponse }) => async (generator, set2, request) => {
  let init = generator.next?.();
  if (set2)
    handleSet(set2);
  if (init instanceof Promise)
    init = await init;
  if (init?.value instanceof ReadableStream)
    generator = init.value;
  else if (init && (typeof init?.done > "u" || init?.done)) {
    if (set2)
      return mapResponse(init.value, set2, request);
    return mapCompactResponse(init.value, request);
  }
  let isSSE = init?.value?.sse ?? generator?.sse ?? set2?.headers["content-type"]?.startsWith("text/event-stream"), format = isSSE ? (data) => `data: ${data}

` : (data) => data, contentType = isSSE ? "text/event-stream" : init?.value && typeof init?.value === "object" ? "application/json" : "text/plain";
  if (set2?.headers) {
    if (!set2.headers["transfer-encoding"])
      set2.headers["transfer-encoding"] = "chunked";
    if (!set2.headers["content-type"])
      set2.headers["content-type"] = contentType;
    if (!set2.headers["cache-control"])
      set2.headers["cache-control"] = "no-cache";
  } else
    set2 = { status: 200, headers: { "content-type": contentType, "transfer-encoding": "chunked", "cache-control": "no-cache", connection: "keep-alive" } };
  let isBrowser = request?.headers.has("Origin");
  return new Response(new ReadableStream({ async start(controller) {
    let end = !1;
    if (request?.signal?.addEventListener("abort", () => {
      end = !0;
      try {
        controller.close();
      } catch {}
    }), !init || init.value instanceof ReadableStream)
      ;
    else if (init.value !== void 0 && init.value !== null)
      if (init.value.toSSE)
        controller.enqueue(init.value.toSSE());
      else if (typeof init.value === "object")
        try {
          controller.enqueue(format(JSON.stringify(init.value)));
        } catch {
          controller.enqueue(format(init.value.toString()));
        }
      else
        controller.enqueue(format(init.value.toString()));
    try {
      for await (let chunk of generator) {
        if (end)
          break;
        if (chunk === void 0 || chunk === null)
          continue;
        if (chunk.toSSE)
          controller.enqueue(chunk.toSSE());
        else {
          if (typeof chunk === "object")
            try {
              controller.enqueue(format(JSON.stringify(chunk)));
            } catch {
              controller.enqueue(format(chunk.toString()));
            }
          else
            controller.enqueue(format(chunk.toString()));
          if (!allowRapidStream && isBrowser && !isSSE)
            await new Promise((resolve) => setTimeout(() => resolve(), 0));
        }
      }
    } catch (error) {
      console.warn(error);
    }
    try {
      controller.close();
    } catch {}
  } }), set2);
};
async function* streamResponse(response) {
  let body = response.body;
  if (!body)
    return;
  let reader = body.getReader(), decoder = /* @__PURE__ */ new TextDecoder;
  try {
    while (!0) {
      let { done, value } = await reader.read();
      if (done)
        break;
      if (typeof value === "string")
        yield value;
      else
        yield decoder.decode(value);
    }
  } finally {
    reader.releaseLock();
  }
}
var handleSet = (set2) => {
  if (typeof set2.status === "string")
    set2.status = StatusMap[set2.status];
  if (set2.cookie && isNotEmpty(set2.cookie)) {
    let cookie = serializeCookie(set2.cookie);
    if (cookie)
      set2.headers["set-cookie"] = cookie;
  }
  if (set2.headers["set-cookie"] && Array.isArray(set2.headers["set-cookie"]))
    set2.headers = parseSetCookies(new Headers(set2.headers), set2.headers["set-cookie"]);
}, createResponseHandler = (handler) => {
  let handleStream = createStreamHandler(handler);
  return (response, set2, request) => {
    let isCookieSet = !1;
    if (set2.headers instanceof Headers)
      for (let key of set2.headers.keys())
        if (key === "set-cookie") {
          if (isCookieSet)
            continue;
          isCookieSet = !0;
          for (let cookie of set2.headers.getSetCookie())
            response.headers.append("set-cookie", cookie);
        } else
          response.headers.append(key, set2.headers?.get(key) ?? "");
    else
      for (let key in set2.headers)
        response.headers.append(key, set2.headers[key]);
    let status2 = set2.status ?? 200;
    if (response.status !== status2 && status2 !== 200 && (response.status <= 300 || response.status > 400)) {
      let newResponse = new Response(response.body, { headers: response.headers, status: set2.status });
      if (!newResponse.headers.has("content-length") && newResponse.headers.get("transfer-encoding") === "chunked")
        return handleStream(streamResponse(newResponse), responseToSetHeaders(newResponse, set2), request);
      return newResponse;
    }
    if (!response.headers.has("content-length") && response.headers.get("transfer-encoding") === "chunked")
      return handleStream(streamResponse(response), responseToSetHeaders(response, set2), request);
    return response;
  };
};
async function tee(source, branches = 2) {
  let buffer = [], done = !1, waiting = [];
  (async () => {
    for await (let value of source)
      buffer.push(value), waiting.forEach((w) => w.resolve()), waiting = [];
    done = !0, waiting.forEach((w) => w.resolve());
  })();
  async function* makeIterator() {
    let i = 0;
    while (!0)
      if (i < buffer.length)
        yield buffer[i++];
      else if (done)
        return;
      else
        await new Promise((resolve) => waiting.push({ resolve }));
  }
  return Array.from({ length: branches }, makeIterator);
}
var handleElysiaFile = (file2, set2 = { headers: {} }) => {
  let path = file2.path, contentType = mime[path.slice(path.lastIndexOf(".") + 1)];
  if (contentType)
    set2.headers["content-type"] = contentType;
  if (file2.stats && set2.status !== 206 && set2.status !== 304 && set2.status !== 412 && set2.status !== 416)
    return file2.stats.then((stat2) => {
      let size = stat2.size;
      if (size !== void 0)
        set2.headers["content-range"] = `bytes 0-${size - 1}/${size}`, set2.headers["content-length"] = size;
      return handleFile(file2.value, set2);
    });
  return handleFile(file2.value, set2);
}, mapResponse = (response, set2, request) => {
  if (isNotEmpty(set2.headers) || set2.status !== 200 || set2.cookie)
    switch (handleSet(set2), response?.constructor?.name) {
      case "String":
        return set2.headers["content-type"] = "text/plain", new Response(response, set2);
      case "Array":
      case "Object":
        return set2.headers["content-type"] = "application/json", new Response(JSON.stringify(response), set2);
      case "ElysiaFile":
        return handleElysiaFile(response, set2);
      case "File":
        return handleFile(response, set2);
      case "Blob":
        return handleFile(response, set2);
      case "ElysiaCustomStatusResponse":
        return set2.status = response.code, mapResponse(response.response, set2, request);
      case void 0:
        if (!response)
          return new Response("", set2);
        return new Response(JSON.stringify(response), set2);
      case "Response":
        return handleResponse(response, set2, request);
      case "Error":
        return errorToResponse(response, set2);
      case "Promise":
        return response.then((x) => mapResponse(x, set2, request));
      case "Function":
        return mapResponse(response(), set2, request);
      case "Number":
      case "Boolean":
        return new Response(response.toString(), set2);
      case "Cookie":
        if (response instanceof Cookie)
          return new Response(response.value, set2);
        return new Response(response?.toString(), set2);
      case "FormData":
        return new Response(response, set2);
      default:
        if (response instanceof Response)
          return handleResponse(response, set2, request);
        if (response instanceof Promise)
          return response.then((x) => mapResponse(x, set2));
        if (response instanceof Error)
          return errorToResponse(response, set2);
        if (response instanceof ElysiaCustomStatusResponse)
          return set2.status = response.code, mapResponse(response.response, set2, request);
        if (typeof response?.next === "function" || response instanceof ReadableStream)
          return handleStream(response, set2, request);
        if (typeof response?.then === "function")
          return response.then((x) => mapResponse(x, set2));
        if (typeof response?.toResponse === "function")
          return mapResponse(response.toResponse(), set2);
        if ("charCodeAt" in response) {
          let code = response.charCodeAt(0);
          if (code === 123 || code === 91) {
            if (!set2.headers["Content-Type"])
              set2.headers["Content-Type"] = "application/json";
            return new Response(JSON.stringify(response), set2);
          }
        }
        return new Response(response, set2);
    }
  if (typeof response?.next === "function" || response instanceof ReadableStream)
    return handleStream(response, set2, request);
  return mapCompactResponse(response, request);
}, mapEarlyResponse = (response, set2, request) => {
  if (response === void 0 || response === null)
    return;
  if (isNotEmpty(set2.headers) || set2.status !== 200 || set2.cookie)
    switch (handleSet(set2), response?.constructor?.name) {
      case "String":
        return set2.headers["content-type"] = "text/plain", new Response(response, set2);
      case "Array":
      case "Object":
        return set2.headers["content-type"] = "application/json", new Response(JSON.stringify(response), set2);
      case "ElysiaFile":
        return handleElysiaFile(response, set2);
      case "File":
        return handleFile(response, set2);
      case "Blob":
        return handleFile(response, set2);
      case "ElysiaCustomStatusResponse":
        return set2.status = response.code, mapEarlyResponse(response.response, set2, request);
      case void 0:
        if (!response)
          return;
        return new Response(JSON.stringify(response), set2);
      case "Response":
        return handleResponse(response, set2, request);
      case "Promise":
        return response.then((x) => mapEarlyResponse(x, set2));
      case "Error":
        return errorToResponse(response, set2);
      case "Function":
        return mapEarlyResponse(response(), set2);
      case "Number":
      case "Boolean":
        return new Response(response.toString(), set2);
      case "FormData":
        return new Response(response);
      case "Cookie":
        if (response instanceof Cookie)
          return new Response(response.value, set2);
        return new Response(response?.toString(), set2);
      default:
        if (response instanceof Response)
          return handleResponse(response, set2, request);
        if (response instanceof Promise)
          return response.then((x) => mapEarlyResponse(x, set2));
        if (response instanceof Error)
          return errorToResponse(response, set2);
        if (response instanceof ElysiaCustomStatusResponse)
          return set2.status = response.code, mapEarlyResponse(response.response, set2, request);
        if (typeof response?.next === "function" || response instanceof ReadableStream)
          return handleStream(response, set2, request);
        if (typeof response?.then === "function")
          return response.then((x) => mapEarlyResponse(x, set2));
        if (typeof response?.toResponse === "function")
          return mapEarlyResponse(response.toResponse(), set2);
        if ("charCodeAt" in response) {
          let code = response.charCodeAt(0);
          if (code === 123 || code === 91) {
            if (!set2.headers["Content-Type"])
              set2.headers["Content-Type"] = "application/json";
            return new Response(JSON.stringify(response), set2);
          }
        }
        return new Response(response, set2);
    }
  else
    switch (response?.constructor?.name) {
      case "String":
        return set2.headers["content-type"] = "text/plain", new Response(response);
      case "Array":
      case "Object":
        return set2.headers["content-type"] = "application/json", new Response(JSON.stringify(response), set2);
      case "ElysiaFile":
        return handleElysiaFile(response, set2);
      case "File":
        return handleFile(response, set2);
      case "Blob":
        return handleFile(response, set2);
      case "ElysiaCustomStatusResponse":
        return set2.status = response.code, mapEarlyResponse(response.response, set2, request);
      case void 0:
        if (!response)
          return /* @__PURE__ */ new Response("");
        return new Response(JSON.stringify(response), { headers: { "content-type": "application/json" } });
      case "Response":
        return response;
      case "Promise":
        return response.then((x) => {
          let r = mapEarlyResponse(x, set2);
          if (r !== void 0)
            return r;
        });
      case "Error":
        return errorToResponse(response, set2);
      case "Function":
        return mapCompactResponse(response(), request);
      case "Number":
      case "Boolean":
        return new Response(response.toString());
      case "Cookie":
        if (response instanceof Cookie)
          return new Response(response.value, set2);
        return new Response(response?.toString(), set2);
      case "FormData":
        return new Response(response);
      default:
        if (response instanceof Response)
          return response;
        if (response instanceof Promise)
          return response.then((x) => mapEarlyResponse(x, set2));
        if (response instanceof Error)
          return errorToResponse(response, set2);
        if (response instanceof ElysiaCustomStatusResponse)
          return set2.status = response.code, mapEarlyResponse(response.response, set2, request);
        if (typeof response?.next === "function" || response instanceof ReadableStream)
          return handleStream(response, set2, request);
        if (typeof response?.then === "function")
          return response.then((x) => mapEarlyResponse(x, set2));
        if (typeof response?.toResponse === "function")
          return mapEarlyResponse(response.toResponse(), set2);
        if ("charCodeAt" in response) {
          let code = response.charCodeAt(0);
          if (code === 123 || code === 91) {
            if (!set2.headers["Content-Type"])
              set2.headers["Content-Type"] = "application/json";
            return new Response(JSON.stringify(response), set2);
          }
        }
        return new Response(response);
    }
}, mapCompactResponse = (response, request) => {
  switch (response?.constructor?.name) {
    case "String":
      return new Response(response, { headers: { "Content-Type": "text/plain" } });
    case "Object":
    case "Array":
      return new Response(JSON.stringify(response), { headers: { "Content-Type": "application/json" } });
    case "ElysiaFile":
      return handleElysiaFile(response);
    case "File":
      return handleFile(response);
    case "Blob":
      return handleFile(response);
    case "ElysiaCustomStatusResponse":
      return mapResponse(response.response, { status: response.code, headers: {} });
    case void 0:
      if (!response)
        return /* @__PURE__ */ new Response("");
      return new Response(JSON.stringify(response), { headers: { "content-type": "application/json" } });
    case "Response":
      return response;
    case "Error":
      return errorToResponse(response);
    case "Promise":
      return response.then((x) => mapCompactResponse(x, request));
    case "Function":
      return mapCompactResponse(response(), request);
    case "Number":
    case "Boolean":
      return new Response(response.toString());
    case "FormData":
      return new Response(response);
    default:
      if (response instanceof Response)
        return response;
      if (response instanceof Promise)
        return response.then((x) => mapCompactResponse(x, request));
      if (response instanceof Error)
        return errorToResponse(response);
      if (response instanceof ElysiaCustomStatusResponse)
        return mapResponse(response.response, { status: response.code, headers: {} });
      if (typeof response?.next === "function" || response instanceof ReadableStream)
        return handleStream(response, void 0, request);
      if (typeof response?.then === "function")
        return response.then((x) => mapResponse(x, set));
      if (typeof response?.toResponse === "function")
        return mapCompactResponse(response.toResponse());
      if ("charCodeAt" in response) {
        let code = response.charCodeAt(0);
        if (code === 123 || code === 91)
          return new Response(JSON.stringify(response), { headers: { "Content-Type": "application/json" } });
      }
      return new Response(response);
  }
}, errorToResponse = (error, set2) => {
  if (typeof error?.toResponse === "function") {
    let raw = error.toResponse(), targetSet = set2 ?? { headers: {}, status: 200, redirect: "" }, apply = (resolved) => {
      if (resolved instanceof Response)
        targetSet.status = resolved.status;
      return mapResponse(resolved, targetSet);
    };
    return typeof raw?.then === "function" ? raw.then(apply) : apply(raw);
  }
  return new Response(JSON.stringify({ name: error?.name, message: error?.message, cause: error?.cause }), { status: set2?.status !== 200 ? set2?.status ?? 500 : 500, headers: set2?.headers });
}, createStaticHandler = (handle, hooks, setHeaders = {}) => {
  if (typeof handle === "function")
    return;
  let response = mapResponse(handle, { headers: setHeaders });
  if (!hooks.parse?.length && !hooks.transform?.length && !hooks.beforeHandle?.length && !hooks.afterHandle?.length)
    return () => response.clone();
}, handleResponse = createResponseHandler({ mapResponse, mapCompactResponse }), handleStream = createStreamHandler({ mapResponse, mapCompactResponse }), WebStandardAdapter = { name: "web-standard", isWebStandard: !0, handler: { mapResponse, mapEarlyResponse, mapCompactResponse, createStaticHandler }, composeHandler: { mapResponseContext: "c.request", preferWebstandardHeaders: !0, headers: `c.headers={}
for(const [k,v] of c.request.headers.entries())c.headers[k]=v
`, parser: { json(isOptional) {
  if (isOptional)
    return `try{c.body=await c.request.json()}catch{}
`;
  return `c.body=await c.request.json()
`;
}, text() {
  return `c.body=await c.request.text()
`;
}, urlencoded() {
  return `c.body=parseQuery(await c.request.text())
`;
}, arrayBuffer() {
  return `c.body=await c.request.arrayBuffer()
`;
}, formData(isOptional) {
  let fnLiteral = `
c.body={}
`;
  if (isOptional)
    fnLiteral += "let form;try{form=await c.request.formData()}catch{}";
  else
    fnLiteral += `const form=await c.request.formData()
`;
  return fnLiteral + `for(const key of form.keys()){if(c.body[key]) continue
const value=form.getAll(key)
if(value.length===1)c.body[key]=value[0]
else c.body[key]=value}`;
} } }, async stop(app, closeActiveConnections) {
  if (!app.server)
    throw Error("Elysia isn't running. Call `app.listen` to start the server.");
  if (app.server) {
    if (await app.server.stop(closeActiveConnections), app.server = null, app.event.stop?.length)
      for (let i = 0;i < app.event.stop.length; i++)
        app.event.stop[i].fn(app);
  }
}, composeGeneralHandler: { parameters: "r", createContext(app) {
  let decoratorsLiteral = "", fnLiteral = "", defaultHeaders = app.setHeaders;
  for (let key of Object.keys(app.decorator))
    decoratorsLiteral += `,'${key}':decorator['${key}']`;
  let standardHostname = app.config.handler?.standardHostname ?? !0, hasTrace = !!app.event.trace?.length;
  if (fnLiteral += `const u=r.url,s=u.indexOf('/',${standardHostname ? 11 : 7}),qi=u.indexOf('?',s+1),p=u.substring(s,qi===-1?undefined:qi)
`, hasTrace)
    fnLiteral += `const id=randomId()
`;
  if (fnLiteral += "const c={request:r,store,qi,path:p,url:u,redirect,status,set:{headers:", fnLiteral += Object.keys(defaultHeaders ?? {}).length ? "Object.assign({},app.setHeaders)" : "Object.create(null)", fnLiteral += ",status:200}", app.inference.server)
    fnLiteral += ",get server(){return app.getServer()}";
  if (hasTrace)
    fnLiteral += ",[ELYSIA_REQUEST_ID]:id";
  return fnLiteral += decoratorsLiteral, fnLiteral += `}
`, fnLiteral;
}, error404(hasEventHook, hasErrorHook, afterHandle = "") {
  let findDynamicRoute = "if(route===null){" + afterHandle + (hasErrorHook ? "" : "c.set.status=404") + `
return `;
  if (hasErrorHook)
    findDynamicRoute += `app.handleError(c,notFound,false,${this.parameters})`;
  else
    findDynamicRoute += hasEventHook ? "c.response=c.responseValue=new Response(error404Message,{status:c.set.status===200?404:c.set.status,headers:c.set.headers})" : "c.response=c.responseValue=error404.clone()";
  return findDynamicRoute += "}", { declare: hasErrorHook ? "" : `const error404Message=notFound.message.toString()
const error404=new Response(error404Message,{status:404})
`, code: findDynamicRoute };
} }, composeError: { mapResponseContext: "", validationError: "set.headers['content-type']='application/json';return mapResponse(error.message,set)", unknownError: "set.status=error.status??set.status??500;return mapResponse(error.message,set)" }, listen() {
  return () => {
    throw Error("WebStandard does not support listen, you might want to export default Elysia.fetch instead");
  };
} };
function isCloudflareWorker() {
  try {
    if (typeof caches < "u" && typeof caches.default < "u")
      return !0;
    if (typeof WebSocketPair < "u")
      return !0;
  } catch {
    return !1;
  }
  return !1;
}
var CloudflareAdapter = { ...WebStandardAdapter, name: "cloudflare-worker", composeGeneralHandler: { ...WebStandardAdapter.composeGeneralHandler, error404(hasEventHook, hasErrorHook, afterHandle) {
  let { code } = WebStandardAdapter.composeGeneralHandler.error404(hasEventHook, hasErrorHook, afterHandle);
  return { code, declare: hasErrorHook ? "" : `const error404Message=notFound.message.toString()
const error404={clone:()=>new Response(error404Message,{status:404})}
` };
} }, beforeCompile(app) {
  for (let route of app.routes)
    route.compile();
}, listen(app) {
  return (options, callback) => {
    console.warn("Cloudflare Worker does not support listen method. Please export default Elysia instance instead."), app.compile();
  };
} }, separateFunction = (code) => {
  if (code.startsWith("async"))
    code = code.slice(5);
  code = code.trimStart();
  let index = -1;
  if (code.charCodeAt(0) === 40) {
    if (index = code.indexOf("=>", code.indexOf(")")), index !== -1) {
      let bracketEndIndex = index;
      while (bracketEndIndex > 0)
        if (code.charCodeAt(--bracketEndIndex) === 41)
          break;
      let body = code.slice(index + 2);
      if (body.charCodeAt(0) === 32)
        body = body.trimStart();
      return [code.slice(1, bracketEndIndex), body, { isArrowReturn: body.charCodeAt(0) !== 123 }];
    }
  }
  if (/^(\w+)=>/g.test(code)) {
    if (index = code.indexOf("=>"), index !== -1) {
      let body = code.slice(index + 2);
      if (body.charCodeAt(0) === 32)
        body = body.trimStart();
      return [code.slice(0, index), body, { isArrowReturn: body.charCodeAt(0) !== 123 }];
    }
  }
  if (code.startsWith("function")) {
    index = code.indexOf("(");
    let end = code.indexOf(")");
    return [code.slice(index + 1, end), code.slice(end + 2), { isArrowReturn: !1 }];
  }
  let start = code.indexOf("(");
  if (start !== -1) {
    let sep = code.indexOf(`
`, 2), parameter = code.slice(0, sep), end = parameter.lastIndexOf(")") + 1, body = code.slice(sep + 1);
    return [parameter.slice(start, end), "{" + body, { isArrowReturn: !1 }];
  }
  let x = code.split(`
`, 2);
  return [x[0], x[1], { isArrowReturn: !1 }];
}, bracketPairRange = (parameter) => {
  let start = parameter.indexOf("{");
  if (start === -1)
    return [-1, 0];
  let end = start + 1, deep = 1;
  for (;end < parameter.length; end++) {
    let char = parameter.charCodeAt(end);
    if (char === 123)
      deep++;
    else if (char === 125)
      deep--;
    if (deep === 0)
      break;
  }
  if (deep !== 0)
    return [0, parameter.length];
  return [start, end + 1];
}, bracketPairRangeReverse = (parameter) => {
  let end = parameter.lastIndexOf("}");
  if (end === -1)
    return [-1, 0];
  let start = end - 1, deep = 1;
  for (;start >= 0; start--) {
    let char = parameter.charCodeAt(start);
    if (char === 125)
      deep++;
    else if (char === 123)
      deep--;
    if (deep === 0)
      break;
  }
  if (deep !== 0)
    return [-1, 0];
  return [start, end + 1];
}, removeColonAlias = (parameter) => {
  while (!0) {
    let start = parameter.indexOf(":");
    if (start === -1)
      break;
    let end = parameter.indexOf(",", start);
    if (end === -1)
      end = parameter.indexOf("}", start) - 1;
    if (end === -2)
      end = parameter.length;
    parameter = parameter.slice(0, start) + parameter.slice(end);
  }
  return parameter;
}, retrieveRootParamters = (parameter) => {
  let hasParenthesis = !1;
  if (parameter.charCodeAt(0) === 40)
    parameter = parameter.slice(1, -1);
  if (parameter.charCodeAt(0) === 123)
    hasParenthesis = !0, parameter = parameter.slice(1, -1);
  parameter = parameter.replace(/( |\t|\n)/g, "").trim();
  let parameters = [];
  while (!0) {
    let [start, end] = bracketPairRange(parameter);
    if (start === -1)
      break;
    if (parameters.push(parameter.slice(0, start - 1)), parameter.charCodeAt(end) === 44)
      end++;
    parameter = parameter.slice(end);
  }
  if (parameter = removeColonAlias(parameter), parameter)
    parameters = parameters.concat(parameter.split(","));
  let parameterMap = Object.create(null);
  for (let p of parameters) {
    if (p.indexOf(",") === -1) {
      parameterMap[p] = !0;
      continue;
    }
    for (let q of p.split(","))
      parameterMap[q.trim()] = !0;
  }
  return { hasParenthesis, parameters: parameterMap };
}, findParameterReference = (parameter, inference) => {
  let { parameters, hasParenthesis } = retrieveRootParamters(parameter);
  if (parameters.query)
    inference.query = !0;
  if (parameters.headers)
    inference.headers = !0;
  if (parameters.body)
    inference.body = !0;
  if (parameters.cookie)
    inference.cookie = !0;
  if (parameters.set)
    inference.set = !0;
  if (parameters.server)
    inference.server = !0;
  if (parameters.route)
    inference.route = !0;
  if (parameters.url)
    inference.url = !0;
  if (parameters.path)
    inference.path = !0;
  if (hasParenthesis)
    return `{ ${Object.keys(parameters).join(", ")} }`;
  return Object.keys(parameters).join(", ");
}, findEndIndex = (type, content, index) => {
  let regex2 = new RegExp(`${type.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\n\\t,; ]`);
  if (index !== void 0)
    regex2.lastIndex = index;
  let match = regex2.exec(content);
  return match ? match.index : -1;
}, findAlias = (type, body, depth = 0) => {
  if (depth > 5)
    return [];
  let aliases = [], content = body;
  while (!0) {
    let index = findEndIndex(" = " + type, content);
    if (index === -1)
      index = findEndIndex("=" + type, content);
    if (index === -1) {
      let lastIndex = content.indexOf(" = " + type);
      if (lastIndex === -1)
        lastIndex = content.indexOf("=" + type);
      if (lastIndex + 3 + type.length !== content.length)
        break;
      index = lastIndex;
    }
    let part = content.slice(0, index), lastPart = part.lastIndexOf(" "), variable = part.slice(lastPart !== -1 ? lastPart + 1 : -1);
    if (variable === "}") {
      let [start, end] = bracketPairRangeReverse(part);
      aliases.push(removeColonAlias(content.slice(start, end))), content = content.slice(index + 3 + type.length);
      continue;
    }
    while (variable.charCodeAt(0) === 44)
      variable = variable.slice(1);
    while (variable.charCodeAt(0) === 9)
      variable = variable.slice(1);
    if (!variable.includes("("))
      aliases.push(variable);
    content = content.slice(index + 3 + type.length);
  }
  for (let alias of aliases) {
    if (alias.charCodeAt(0) === 123)
      continue;
    let deepAlias = findAlias(alias, body);
    if (deepAlias.length > 0)
      aliases.push(...deepAlias);
  }
  return aliases;
}, extractMainParameter = (parameter) => {
  if (!parameter)
    return;
  if (parameter.charCodeAt(0) !== 123)
    return parameter;
  if (parameter = parameter.slice(2, -2), !parameter.includes(",")) {
    if (parameter.indexOf("...") !== -1)
      return parameter.slice(parameter.indexOf("...") + 3);
    return;
  }
  let spreadIndex = parameter.indexOf("...");
  if (spreadIndex === -1)
    return;
  return parameter.slice(spreadIndex + 3).trimEnd();
}, inferBodyReference = (code, aliases, inference) => {
  let access = (type, alias) => new RegExp(`${alias}\\.(${type})|${alias}\\["${type}"\\]|${alias}\\['${type}'\\]`).test(code);
  for (let alias of aliases) {
    if (!alias)
      continue;
    if (alias.charCodeAt(0) === 123) {
      let parameters = retrieveRootParamters(alias).parameters;
      if (parameters.query)
        inference.query = !0;
      if (parameters.headers)
        inference.headers = !0;
      if (parameters.body)
        inference.body = !0;
      if (parameters.cookie)
        inference.cookie = !0;
      if (parameters.set)
        inference.set = !0;
      if (parameters.server)
        inference.server = !0;
      if (parameters.url)
        inference.url = !0;
      if (parameters.route)
        inference.route = !0;
      if (parameters.path)
        inference.path = !0;
      continue;
    }
    if (!inference.query && (access("query", alias) || code.includes("return " + alias) || code.includes("return " + alias + ".query")))
      inference.query = !0;
    if (!inference.headers && access("headers", alias))
      inference.headers = !0;
    if (!inference.body && access("body", alias))
      inference.body = !0;
    if (!inference.cookie && access("cookie", alias))
      inference.cookie = !0;
    if (!inference.set && access("set", alias))
      inference.set = !0;
    if (!inference.server && access("server", alias))
      inference.server = !0;
    if (!inference.route && access("route", alias))
      inference.route = !0;
    if (!inference.url && access("url", alias))
      inference.url = !0;
    if (!inference.path && access("path", alias))
      inference.path = !0;
    if (inference.query && inference.headers && inference.body && inference.cookie && inference.set && inference.server && inference.route && inference.url && inference.path)
      break;
  }
  return aliases;
}, isContextPassToFunction = (context, body, inference) => {
  try {
    let captureFunction = new RegExp(`\\w\\((.*?)?${context}`, "gs");
    captureFunction.test(body);
    let nextChar = body.charCodeAt(captureFunction.lastIndex);
    if (nextChar === 41 || nextChar === 44)
      return inference.query = !0, inference.headers = !0, inference.body = !0, inference.cookie = !0, inference.set = !0, inference.server = !0, inference.url = !0, inference.route = !0, inference.path = !0, !0;
    return !1;
  } catch (error) {
    return console.log("[Sucrose] warning: unexpected isContextPassToFunction error, you may continue development as usual but please report the following to maintainers:"), console.log("--- body ---"), console.log(body), console.log("--- context ---"), console.log(context), !0;
  }
}, pendingGC, caches2 = {}, clearSucroseCache = (delay) => {
  if (delay === null || isCloudflareWorker())
    return;
  if (delay === void 0)
    delay = 295000;
  if (pendingGC)
    clearTimeout(pendingGC);
  pendingGC = setTimeout(() => {
    if (caches2 = {}, pendingGC = void 0, isBun)
      Bun.gc(!1);
  }, delay);
}, mergeInference = (a, b) => ({ body: a.body || b.body, cookie: a.cookie || b.cookie, headers: a.headers || b.headers, query: a.query || b.query, set: a.set || b.set, server: a.server || b.server, url: a.url || b.url, route: a.route || b.route, path: a.path || b.path }), sucrose = (lifeCycle, inference = { query: !1, headers: !1, body: !1, cookie: !1, set: !1, server: !1, url: !1, route: !1, path: !1 }, settings = {}) => {
  let events = [];
  if (lifeCycle.request?.length)
    events.push(...lifeCycle.request);
  if (lifeCycle.beforeHandle?.length)
    events.push(...lifeCycle.beforeHandle);
  if (lifeCycle.parse?.length)
    events.push(...lifeCycle.parse);
  if (lifeCycle.error?.length)
    events.push(...lifeCycle.error);
  if (lifeCycle.transform?.length)
    events.push(...lifeCycle.transform);
  if (lifeCycle.afterHandle?.length)
    events.push(...lifeCycle.afterHandle);
  if (lifeCycle.mapResponse?.length)
    events.push(...lifeCycle.mapResponse);
  if (lifeCycle.afterResponse?.length)
    events.push(...lifeCycle.afterResponse);
  if (lifeCycle.handler && typeof lifeCycle.handler === "function")
    events.push(lifeCycle.handler);
  for (let i = 0;i < events.length; i++) {
    let e = events[i];
    if (!e)
      continue;
    let event = typeof e === "object" ? e.fn : e;
    if (typeof event !== "function")
      continue;
    let content = event.toString(), key = checksum(content), cachedInference = caches2[key];
    if (cachedInference) {
      inference = mergeInference(inference, cachedInference);
      continue;
    }
    clearSucroseCache(settings.gcTime);
    let fnInference = { query: !1, headers: !1, body: !1, cookie: !1, set: !1, server: !1, url: !1, route: !1, path: !1 }, [parameter, body] = separateFunction(content), rootParameters = findParameterReference(parameter, fnInference), mainParameter = extractMainParameter(rootParameters);
    if (mainParameter) {
      let aliases = findAlias(mainParameter, body.slice(1, -1));
      aliases.splice(0, -1, mainParameter);
      let code = body;
      if (code.charCodeAt(0) === 123 && code.charCodeAt(body.length - 1) === 125)
        code = code.slice(1, -1);
      if (!isContextPassToFunction(mainParameter, code, fnInference))
        inferBodyReference(code, aliases, fnInference);
      if (!fnInference.query && code.includes("return " + mainParameter + ".query"))
        fnInference.query = !0;
    }
    if (!caches2[key])
      caches2[key] = fnInference;
    if (inference = mergeInference(inference, fnInference), inference.query && inference.headers && inference.body && inference.cookie && inference.set && inference.server && inference.url && inference.route && inference.path)
      break;
  }
  return inference;
}, mapResponse2 = (response, set2, request) => {
  if (isNotEmpty(set2.headers) || set2.status !== 200 || set2.cookie)
    switch (handleSet(set2), response?.constructor?.name) {
      case "String":
        return new Response(response, set2);
      case "Array":
      case "Object":
        return set2.headers["content-type"] = "application/json", new Response(JSON.stringify(response), set2);
      case "ElysiaFile":
        return handleFile(response.value, set2);
      case "File":
        return handleFile(response, set2);
      case "Blob":
        return handleFile(response, set2);
      case "ElysiaCustomStatusResponse":
        return set2.status = response.code, mapResponse2(response.response, set2, request);
      case void 0:
        if (!response)
          return new Response("", set2);
        return new Response(JSON.stringify(response), set2);
      case "Response":
        return handleResponse2(response, set2, request);
      case "Error":
        return errorToResponse2(response, set2);
      case "Promise":
        return response.then((x) => mapResponse2(x, set2, request));
      case "Function":
        return mapResponse2(response(), set2, request);
      case "Number":
      case "Boolean":
        return new Response(response.toString(), set2);
      case "Cookie":
        if (response instanceof Cookie)
          return new Response(response.value, set2);
        return new Response(response?.toString(), set2);
      case "FormData":
        return new Response(response, set2);
      default:
        if (response instanceof Response)
          return handleResponse2(response, set2, request);
        if (response instanceof Promise)
          return response.then((x) => mapResponse2(x, set2));
        if (response instanceof Error)
          return errorToResponse2(response, set2);
        if (response instanceof ElysiaCustomStatusResponse)
          return set2.status = response.code, mapResponse2(response.response, set2, request);
        if (typeof response?.next === "function" || response instanceof ReadableStream)
          return handleStream2(response, set2, request);
        if (typeof response?.then === "function")
          return response.then((x) => mapResponse2(x, set2));
        if (typeof response?.toResponse === "function")
          return mapResponse2(response.toResponse(), set2);
        if ("charCodeAt" in response) {
          let code = response.charCodeAt(0);
          if (code === 123 || code === 91) {
            if (!set2.headers["Content-Type"])
              set2.headers["Content-Type"] = "application/json";
            return new Response(JSON.stringify(response), set2);
          }
        }
        return new Response(response, set2);
    }
  if (typeof response?.next === "function" || response instanceof ReadableStream)
    return handleStream2(response, set2, request);
  return mapCompactResponse2(response, request);
}, mapEarlyResponse2 = (response, set2, request) => {
  if (response === void 0 || response === null)
    return;
  if (isNotEmpty(set2.headers) || set2.status !== 200 || set2.cookie)
    switch (handleSet(set2), response?.constructor?.name) {
      case "String":
        return new Response(response, set2);
      case "Array":
      case "Object":
        return set2.headers["content-type"] = "application/json", new Response(JSON.stringify(response), set2);
      case "ElysiaFile":
        return handleFile(response.value, set2);
      case "File":
        return handleFile(response, set2);
      case "Blob":
        return handleFile(response, set2);
      case "ElysiaCustomStatusResponse":
        return set2.status = response.code, mapEarlyResponse2(response.response, set2, request);
      case void 0:
        if (!response)
          return;
        return new Response(JSON.stringify(response), set2);
      case "Response":
        return handleResponse2(response, set2, request);
      case "Promise":
        return response.then((x) => mapEarlyResponse2(x, set2));
      case "Error":
        return errorToResponse2(response, set2);
      case "Function":
        return mapEarlyResponse2(response(), set2);
      case "Number":
      case "Boolean":
        return new Response(response.toString(), set2);
      case "FormData":
        return new Response(response);
      case "Cookie":
        if (response instanceof Cookie)
          return new Response(response.value, set2);
        return new Response(response?.toString(), set2);
      default:
        if (response instanceof Response)
          return handleResponse2(response, set2, request);
        if (response instanceof Promise)
          return response.then((x) => mapEarlyResponse2(x, set2));
        if (response instanceof Error)
          return errorToResponse2(response, set2);
        if (response instanceof ElysiaCustomStatusResponse)
          return set2.status = response.code, mapEarlyResponse2(response.response, set2, request);
        if (typeof response?.next === "function" || response instanceof ReadableStream)
          return handleStream2(response, set2, request);
        if (typeof response?.then === "function")
          return response.then((x) => mapEarlyResponse2(x, set2));
        if (typeof response?.toResponse === "function")
          return mapEarlyResponse2(response.toResponse(), set2);
        if ("charCodeAt" in response) {
          let code = response.charCodeAt(0);
          if (code === 123 || code === 91) {
            if (!set2.headers["Content-Type"])
              set2.headers["Content-Type"] = "application/json";
            return new Response(JSON.stringify(response), set2);
          }
        }
        return new Response(response, set2);
    }
  else
    switch (response?.constructor?.name) {
      case "String":
        return new Response(response);
      case "Array":
      case "Object":
        return set2.headers["content-type"] = "application/json", new Response(JSON.stringify(response), set2);
      case "ElysiaFile":
        return handleFile(response.value, set2);
      case "File":
        return handleFile(response, set2);
      case "Blob":
        return handleFile(response, set2);
      case "ElysiaCustomStatusResponse":
        return set2.status = response.code, mapEarlyResponse2(response.response, set2, request);
      case void 0:
        if (!response)
          return /* @__PURE__ */ new Response("");
        return new Response(JSON.stringify(response), { headers: { "content-type": "application/json" } });
      case "Response":
        return response;
      case "Promise":
        return response.then((x) => {
          let r = mapEarlyResponse2(x, set2);
          if (r !== void 0)
            return r;
        });
      case "Error":
        return errorToResponse2(response, set2);
      case "Function":
        return mapCompactResponse2(response(), request);
      case "Number":
      case "Boolean":
        return new Response(response.toString());
      case "Cookie":
        if (response instanceof Cookie)
          return new Response(response.value, set2);
        return new Response(response?.toString(), set2);
      case "FormData":
        return new Response(response);
      default:
        if (response instanceof Response)
          return response;
        if (response instanceof Promise)
          return response.then((x) => mapEarlyResponse2(x, set2));
        if (response instanceof Error)
          return errorToResponse2(response, set2);
        if (response instanceof ElysiaCustomStatusResponse)
          return set2.status = response.code, mapEarlyResponse2(response.response, set2, request);
        if (typeof response?.next === "function" || response instanceof ReadableStream)
          return handleStream2(response, set2, request);
        if (typeof response?.then === "function")
          return response.then((x) => mapEarlyResponse2(x, set2));
        if (typeof response?.toResponse === "function")
          return mapEarlyResponse2(response.toResponse(), set2);
        if ("charCodeAt" in response) {
          let code = response.charCodeAt(0);
          if (code === 123 || code === 91) {
            if (!set2.headers["Content-Type"])
              set2.headers["Content-Type"] = "application/json";
            return new Response(JSON.stringify(response), set2);
          }
        }
        return new Response(response);
    }
}, mapCompactResponse2 = (response, request) => {
  switch (response?.constructor?.name) {
    case "String":
      return new Response(response);
    case "Object":
    case "Array":
      return new Response(JSON.stringify(response), { headers: { "Content-Type": "application/json" } });
    case "ElysiaFile":
      return handleFile(response.value);
    case "File":
      return handleFile(response);
    case "Blob":
      return handleFile(response);
    case "ElysiaCustomStatusResponse":
      return mapResponse2(response.response, { status: response.code, headers: {} });
    case void 0:
      if (!response)
        return /* @__PURE__ */ new Response("");
      return new Response(JSON.stringify(response), { headers: { "content-type": "application/json" } });
    case "Response":
      return response;
    case "Error":
      return errorToResponse2(response);
    case "Promise":
      return response.then((x) => mapCompactResponse2(x, request));
    case "Function":
      return mapCompactResponse2(response(), request);
    case "Number":
    case "Boolean":
      return new Response(response.toString());
    case "FormData":
      return new Response(response);
    default:
      if (response instanceof Response)
        return response;
      if (response instanceof Promise)
        return response.then((x) => mapCompactResponse2(x, request));
      if (response instanceof Error)
        return errorToResponse2(response);
      if (response instanceof ElysiaCustomStatusResponse)
        return mapResponse2(response.response, { status: response.code, headers: {} });
      if (typeof response?.next === "function" || response instanceof ReadableStream)
        return handleStream2(response, void 0, request);
      if (typeof response?.then === "function")
        return response.then((x) => mapResponse2(x, set));
      if (typeof response?.toResponse === "function")
        return mapCompactResponse2(response.toResponse());
      if ("charCodeAt" in response) {
        let code = response.charCodeAt(0);
        if (code === 123 || code === 91)
          return new Response(JSON.stringify(response), { headers: { "Content-Type": "application/json" } });
      }
      return new Response(response);
  }
}, errorToResponse2 = (error, set2) => {
  if (typeof error?.toResponse === "function") {
    let raw = error.toResponse(), targetSet = set2 ?? { headers: {}, status: 200, redirect: "" }, apply = (resolved) => {
      if (resolved instanceof Response)
        targetSet.status = resolved.status;
      return mapResponse2(resolved, targetSet);
    };
    return typeof raw?.then === "function" ? raw.then(apply) : apply(raw);
  }
  return new Response(JSON.stringify({ name: error?.name, message: error?.message, cause: error?.cause }), { status: set2?.status !== 200 ? set2?.status ?? 500 : 500, headers: set2?.headers });
}, createStaticHandler2 = (handle, hooks, setHeaders = {}) => {
  if (typeof handle === "function")
    return;
  let response = mapResponse2(handle, { headers: setHeaders });
  if (!hooks.parse?.length && !hooks.transform?.length && !hooks.beforeHandle?.length && !hooks.afterHandle?.length)
    return () => response.clone();
}, handleResponse2 = createResponseHandler({ mapResponse: mapResponse2, mapCompactResponse: mapCompactResponse2 }), handleStream2 = createStreamHandler({ mapResponse: mapResponse2, mapCompactResponse: mapCompactResponse2 }), import_fast_decode_uri_component3 = __toESM2(require_fast_decode_uri_component(), 1), import_fast_decode_uri_component2 = __toESM2(require_fast_decode_uri_component(), 1), KEY_HAS_PLUS = 1, KEY_NEEDS_DECODE = 2, VALUE_HAS_PLUS = 4, VALUE_NEEDS_DECODE = 8;
function parseQueryFromURL(input, startIndex = 0, array, object) {
  let result = Object.create(null), flags = 0, inputLength = input.length, startingIndex = startIndex - 1, equalityIndex = startingIndex;
  for (let i = 0;i < inputLength; i++)
    switch (input.charCodeAt(i)) {
      case 38:
        processKeyValuePair(input, i), startingIndex = i, equalityIndex = i, flags = 0;
        break;
      case 61:
        if (equalityIndex <= startingIndex)
          equalityIndex = i;
        else
          flags |= VALUE_NEEDS_DECODE;
        break;
      case 43:
        if (equalityIndex > startingIndex)
          flags |= VALUE_HAS_PLUS;
        else
          flags |= KEY_HAS_PLUS;
        break;
      case 37:
        if (equalityIndex > startingIndex)
          flags |= VALUE_NEEDS_DECODE;
        else
          flags |= KEY_NEEDS_DECODE;
        break;
    }
  if (startingIndex < inputLength)
    processKeyValuePair(input, inputLength);
  return result;
  function processKeyValuePair(input2, endIndex) {
    let hasBothKeyValuePair = equalityIndex > startingIndex, effectiveEqualityIndex = hasBothKeyValuePair ? equalityIndex : endIndex, keySlice = input2.slice(startingIndex + 1, effectiveEqualityIndex);
    if (!hasBothKeyValuePair && keySlice.length === 0)
      return;
    let finalKey = keySlice;
    if (flags & KEY_HAS_PLUS)
      finalKey = finalKey.replace(/\+/g, " ");
    if (flags & KEY_NEEDS_DECODE)
      finalKey = import_fast_decode_uri_component2.default(finalKey) || finalKey;
    let finalValue = "";
    if (hasBothKeyValuePair) {
      let valueSlice = input2.slice(equalityIndex + 1, endIndex);
      if (flags & VALUE_HAS_PLUS)
        valueSlice = valueSlice.replace(/\+/g, " ");
      if (flags & VALUE_NEEDS_DECODE)
        valueSlice = import_fast_decode_uri_component2.default(valueSlice) || valueSlice;
      finalValue = valueSlice;
    }
    let currentValue = result[finalKey];
    if (array && array?.[finalKey])
      if (finalValue.charCodeAt(0) === 91) {
        if (object && object?.[finalKey])
          finalValue = JSON.parse(finalValue);
        else
          finalValue = finalValue.slice(1, -1).split(",");
        if (currentValue === void 0)
          result[finalKey] = finalValue;
        else if (Array.isArray(currentValue))
          currentValue.push(...finalValue);
        else
          result[finalKey] = finalValue, result[finalKey].unshift(currentValue);
      } else if (currentValue === void 0)
        result[finalKey] = finalValue;
      else if (Array.isArray(currentValue))
        currentValue.push(finalValue);
      else
        result[finalKey] = [currentValue, finalValue];
    else
      result[finalKey] = finalValue;
  }
}
function parseQueryStandardSchema(input, startIndex = 0) {
  let result = Object.create(null), flags = 0, inputLength = input.length, startingIndex = startIndex - 1, equalityIndex = startingIndex;
  for (let i = 0;i < inputLength; i++)
    switch (input.charCodeAt(i)) {
      case 38:
        processKeyValuePair(input, i), startingIndex = i, equalityIndex = i, flags = 0;
        break;
      case 61:
        if (equalityIndex <= startingIndex)
          equalityIndex = i;
        else
          flags |= VALUE_NEEDS_DECODE;
        break;
      case 43:
        if (equalityIndex > startingIndex)
          flags |= VALUE_HAS_PLUS;
        else
          flags |= KEY_HAS_PLUS;
        break;
      case 37:
        if (equalityIndex > startingIndex)
          flags |= VALUE_NEEDS_DECODE;
        else
          flags |= KEY_NEEDS_DECODE;
        break;
    }
  if (startingIndex < inputLength)
    processKeyValuePair(input, inputLength);
  return result;
  function processKeyValuePair(input2, endIndex) {
    let hasBothKeyValuePair = equalityIndex > startingIndex, effectiveEqualityIndex = hasBothKeyValuePair ? equalityIndex : endIndex, keySlice = input2.slice(startingIndex + 1, effectiveEqualityIndex);
    if (!hasBothKeyValuePair && keySlice.length === 0)
      return;
    let finalKey = keySlice;
    if (flags & KEY_HAS_PLUS)
      finalKey = finalKey.replace(/\+/g, " ");
    if (flags & KEY_NEEDS_DECODE)
      finalKey = import_fast_decode_uri_component2.default(finalKey) || finalKey;
    let finalValue = "";
    if (hasBothKeyValuePair) {
      let valueSlice = input2.slice(equalityIndex + 1, endIndex);
      if (flags & VALUE_HAS_PLUS)
        valueSlice = valueSlice.replace(/\+/g, " ");
      if (flags & VALUE_NEEDS_DECODE)
        valueSlice = import_fast_decode_uri_component2.default(valueSlice) || valueSlice;
      finalValue = valueSlice;
    }
    let currentValue = result[finalKey];
    if (finalValue.charCodeAt(0) === 91 && finalValue.charCodeAt(finalValue.length - 1) === 93) {
      try {
        finalValue = JSON.parse(finalValue);
      } catch {}
      if (currentValue === void 0)
        result[finalKey] = finalValue;
      else if (Array.isArray(currentValue))
        currentValue.push(finalValue);
      else
        result[finalKey] = [currentValue, finalValue];
    } else if (finalValue.charCodeAt(0) === 123 && finalValue.charCodeAt(finalValue.length - 1) === 125) {
      try {
        finalValue = JSON.parse(finalValue);
      } catch {}
      if (currentValue === void 0)
        result[finalKey] = finalValue;
      else if (Array.isArray(currentValue))
        currentValue.push(finalValue);
      else
        result[finalKey] = [currentValue, finalValue];
    } else {
      if (finalValue.includes(","))
        finalValue = finalValue.split(",");
      if (currentValue === void 0)
        result[finalKey] = finalValue;
      else if (Array.isArray(currentValue))
        currentValue.push(finalValue);
      else
        result[finalKey] = [currentValue, finalValue];
    }
  }
}
function parseQuery(input) {
  let result = Object.create(null), flags = 0, inputLength = input.length, startingIndex = -1, equalityIndex = -1;
  for (let i = 0;i < inputLength; i++)
    switch (input.charCodeAt(i)) {
      case 38:
        processKeyValuePair(input, i), startingIndex = i, equalityIndex = i, flags = 0;
        break;
      case 61:
        if (equalityIndex <= startingIndex)
          equalityIndex = i;
        else
          flags |= VALUE_NEEDS_DECODE;
        break;
      case 43:
        if (equalityIndex > startingIndex)
          flags |= VALUE_HAS_PLUS;
        else
          flags |= KEY_HAS_PLUS;
        break;
      case 37:
        if (equalityIndex > startingIndex)
          flags |= VALUE_NEEDS_DECODE;
        else
          flags |= KEY_NEEDS_DECODE;
        break;
    }
  if (startingIndex < inputLength)
    processKeyValuePair(input, inputLength);
  return result;
  function processKeyValuePair(input2, endIndex) {
    let hasBothKeyValuePair = equalityIndex > startingIndex, effectiveEqualityIndex = hasBothKeyValuePair ? equalityIndex : endIndex, keySlice = input2.slice(startingIndex + 1, effectiveEqualityIndex);
    if (!hasBothKeyValuePair && keySlice.length === 0)
      return;
    let finalKey = keySlice;
    if (flags & KEY_HAS_PLUS)
      finalKey = finalKey.replace(/\+/g, " ");
    if (flags & KEY_NEEDS_DECODE)
      finalKey = import_fast_decode_uri_component2.default(finalKey) || finalKey;
    let finalValue = "";
    if (hasBothKeyValuePair) {
      let valueSlice = input2.slice(equalityIndex + 1, endIndex);
      if (flags & VALUE_HAS_PLUS)
        valueSlice = valueSlice.replace(/\+/g, " ");
      if (flags & VALUE_NEEDS_DECODE)
        valueSlice = import_fast_decode_uri_component2.default(valueSlice) || valueSlice;
      finalValue = valueSlice;
    }
    let currentValue = result[finalKey];
    if (currentValue === void 0)
      result[finalKey] = finalValue;
    else if (Array.isArray(currentValue))
      currentValue.push(finalValue);
    else
      result[finalKey] = [currentValue, finalValue];
  }
}
var ELYSIA_TRACE = Symbol("ElysiaTrace"), createProcess = () => {
  let { promise, resolve } = Promise.withResolvers(), { promise: end, resolve: resolveEnd } = Promise.withResolvers(), { promise: error, resolve: resolveError } = Promise.withResolvers(), callbacks = [], callbacksEnd = [];
  return [(callback) => {
    if (callback)
      callbacks.push(callback);
    return promise;
  }, (process2) => {
    let processes = [], resolvers = [], groupError = null;
    for (let i = 0;i < (process2.total ?? 0); i++) {
      let { promise: promise2, resolve: resolve2 } = Promise.withResolvers(), { promise: end2, resolve: resolveEnd2 } = Promise.withResolvers(), { promise: error2, resolve: resolveError2 } = Promise.withResolvers(), callbacks2 = [], callbacksEnd2 = [];
      processes.push((callback) => {
        if (callback)
          callbacks2.push(callback);
        return promise2;
      }), resolvers.push((process3) => {
        let result2 = { ...process3, end: end2, error: error2, index: i, onStop(callback) {
          if (callback)
            callbacksEnd2.push(callback);
          return end2;
        } };
        resolve2(result2);
        for (let i2 = 0;i2 < callbacks2.length; i2++)
          callbacks2[i2](result2);
        return (error3 = null) => {
          let end3 = performance.now();
          if (error3)
            groupError = error3;
          let detail = { end: end3, error: error3, get elapsed() {
            return end3 - process3.begin;
          } };
          for (let i2 = 0;i2 < callbacksEnd2.length; i2++)
            callbacksEnd2[i2](detail);
          resolveEnd2(end3), resolveError2(error3);
        };
      });
    }
    let result = { ...process2, end, error, onEvent(callback) {
      for (let i = 0;i < processes.length; i++)
        processes[i](callback);
    }, onStop(callback) {
      if (callback)
        callbacksEnd.push(callback);
      return end;
    } };
    resolve(result);
    for (let i = 0;i < callbacks.length; i++)
      callbacks[i](result);
    return { resolveChild: resolvers, resolve(error2 = null) {
      let end2 = performance.now();
      if (!error2 && groupError)
        error2 = groupError;
      let detail = { end: end2, error: error2, get elapsed() {
        return end2 - process2.begin;
      } };
      for (let i = 0;i < callbacksEnd.length; i++)
        callbacksEnd[i](detail);
      resolveEnd(end2), resolveError(error2);
    } };
  }];
}, createTracer = (traceListener) => (context) => {
  let [onRequest, resolveRequest] = createProcess(), [onParse, resolveParse] = createProcess(), [onTransform, resolveTransform] = createProcess(), [onBeforeHandle, resolveBeforeHandle] = createProcess(), [onHandle, resolveHandle] = createProcess(), [onAfterHandle, resolveAfterHandle] = createProcess(), [onError, resolveError] = createProcess(), [onMapResponse, resolveMapResponse] = createProcess(), [onAfterResponse, resolveAfterResponse] = createProcess();
  return traceListener({ id: context[ELYSIA_REQUEST_ID], context, set: context.set, onRequest, onParse, onTransform, onBeforeHandle, onHandle, onAfterHandle, onMapResponse, onAfterResponse, onError, time: Date.now(), store: context.store }), { request: resolveRequest, parse: resolveParse, transform: resolveTransform, beforeHandle: resolveBeforeHandle, handle: resolveHandle, afterHandle: resolveAfterHandle, error: resolveError, mapResponse: resolveMapResponse, afterResponse: resolveAfterResponse };
}, Kind3 = Symbol.for("TypeBox.Kind"), Hint2 = Symbol.for("TypeBox.Hint"), isSpecialProperty = (name) => /(\ |-|\t|\n|\.|\[|\]|\{|\})/.test(name) || !isNaN(+name[0]), joinProperty = (v1, v2, isOptional = !1) => {
  if (typeof v2 === "number")
    return `${v1}[${v2}]`;
  if (isSpecialProperty(v2))
    return `${v1}${isOptional ? "?." : ""}["${v2}"]`;
  return `${v1}${isOptional ? "?" : ""}.${v2}`;
}, encodeProperty = (v) => isSpecialProperty(v) ? `"${v}"` : v, sanitize = (key, sanitize2 = 0, schema) => {
  if (schema.type !== "string" || schema.const || schema.trusted)
    return key;
  let hof = "";
  for (let i = sanitize2 - 1;i >= 0; i--)
    hof += `d.h${i}(`;
  return hof + key + ")".repeat(sanitize2);
}, mergeObjectIntersection = (schema) => {
  if (!schema.allOf || Kind3 in schema && (schema[Kind3] !== "Intersect" || schema.type !== "object"))
    return schema;
  let { allOf, ...newSchema } = schema;
  if (newSchema.properties = {}, Kind3 in newSchema)
    newSchema[Kind3] = "Object";
  for (let type of allOf) {
    if (type.type !== "object")
      continue;
    let { properties, required, type: _2, [Kind3]: __, ...rest } = type;
    if (required)
      newSchema.required = newSchema.required ? newSchema.required.concat(required) : required;
    Object.assign(newSchema, rest);
    for (let property in type.properties)
      newSchema.properties[property] = mergeObjectIntersection(type.properties[property]);
  }
  return newSchema;
}, handleRecord = (schema, property, instruction) => {
  let child = schema.patternProperties["^(.*)$"] ?? schema.patternProperties[Object.keys(schema.patternProperties)[0]];
  if (!child)
    return property;
  let i = instruction.array;
  instruction.array++;
  let v = `(()=>{const ar${i}s=Object.keys(${property}),ar${i}v={};for(let i=0;i<ar${i}s.length;i++){const ar${i}p=${property}[ar${i}s[i]];ar${i}v[ar${i}s[i]]=${mirror(child, `ar${i}p`, instruction)}`, optionals = instruction.optionalsInArray[i + 1];
  if (optionals)
    for (let oi = 0;oi < optionals.length; oi++) {
      let target = `ar${i}v[ar${i}s[i]]${optionals[oi]}`;
      v += `;if(${target}===undefined)delete ${target}`;
    }
  return v += `}return ar${i}v})()`, v;
}, handleTuple = (schema, property, instruction) => {
  let i = instruction.array;
  instruction.array++;
  let isRoot = property === "v" && !instruction.unions.length, v = "";
  if (!isRoot)
    v = "(()=>{";
  v += `const ar${i}v=[`;
  for (let i2 = 0;i2 < schema.length; i2++) {
    if (i2 !== 0)
      v += ",";
    v += mirror(schema[i2], joinProperty(property, i2, instruction.parentIsOptional), instruction);
  }
  if (v += "];", !isRoot)
    v += `return ar${i}v})()`;
  return v;
};
function deepClone(source, weak = /* @__PURE__ */ new WeakMap) {
  if (source === null || typeof source !== "object" || typeof source === "function")
    return source;
  if (weak.has(source))
    return weak.get(source);
  if (Array.isArray(source)) {
    let copy = Array(source.length);
    weak.set(source, copy);
    for (let i = 0;i < source.length; i++)
      copy[i] = deepClone(source[i], weak);
    return copy;
  }
  if (typeof source === "object") {
    let keys = Object.keys(source).concat(Object.getOwnPropertySymbols(source)), cloned = {};
    for (let key of keys)
      cloned[key] = deepClone(source[key], weak);
    return cloned;
  }
  return source;
}
var handleUnion = (schemas, property, instruction) => {
  if (instruction.TypeCompiler === void 0) {
    if (!instruction.typeCompilerWanred)
      console.warn(Error("[exact-mirror] TypeBox's TypeCompiler is required to use Union")), instruction.typeCompilerWanred = !0;
    return property;
  }
  instruction.unionKeys[property] = 1;
  let ui = instruction.unions.length, typeChecks = instruction.unions[ui] = [], v = `(()=>{
`, unwrapRef = (type) => {
    if (!(Kind3 in type) || !type.$ref)
      return type;
    if (type[Kind3] === "This")
      return deepClone(instruction.definitions[type.$ref]);
    else if (type[Kind3] === "Ref")
      if (!instruction.modules)
        console.warn(Error("[exact-mirror] modules is required when using nested cyclic reference"));
      else
        return instruction.modules.Import(type.$ref);
    return type;
  }, cleanThenCheck = "";
  for (let i = 0;i < schemas.length; i++) {
    let type = unwrapRef(schemas[i]);
    if (Array.isArray(type.anyOf))
      for (let i2 = 0;i2 < type.anyOf.length; i2++)
        type.anyOf[i2] = unwrapRef(type.anyOf[i2]);
    else if (type.items)
      if (Array.isArray(type.items))
        for (let i2 = 0;i2 < type.items.length; i2++)
          type.items[i2] = unwrapRef(type.items[i2]);
      else
        type.items = unwrapRef(type.items);
    typeChecks.push(TypeCompiler.Compile(type)), v += `if(d.unions[${ui}][${i}].Check(${property})){return ${mirror(type, property, { ...instruction, recursion: instruction.recursion + 1, parentIsOptional: !0 })}}
`, cleanThenCheck += (i ? "" : "let ") + "tmp=" + mirror(type, property, { ...instruction, recursion: instruction.recursion + 1, parentIsOptional: !0 }) + `
if(d.unions[${ui}][${i}].Check(tmp))return tmp
`;
  }
  if (cleanThenCheck)
    v += cleanThenCheck;
  return v += `return ${instruction.removeUnknownUnionType ? "undefined" : property}`, v + "})()";
}, mirror = (schema, property, instruction) => {
  if (!schema)
    return "";
  let isRoot = property === "v" && !instruction.unions.length;
  if (Kind3 in schema && schema[Kind3] === "Import" && schema.$ref in schema.$defs)
    return mirror(schema.$defs[schema.$ref], property, { ...instruction, definitions: Object.assign(instruction.definitions, schema.$defs) });
  if (isRoot && schema.type !== "object" && schema.type !== "array" && !schema.anyOf)
    return `return ${sanitize("v", instruction.sanitize?.length, schema)}`;
  if (instruction.recursion >= instruction.recursionLimit)
    return property;
  let v = "";
  if (schema.$id && Hint2 in schema)
    instruction.definitions[schema.$id] = schema;
  switch (schema.type) {
    case "object":
      if (schema[Kind3] === "Record") {
        v = handleRecord(schema, property, instruction);
        break;
      }
      if (schema = mergeObjectIntersection(schema), v += "{", schema.additionalProperties)
        v += `...${property},`;
      let keys = Object.keys(schema.properties);
      for (let i2 = 0;i2 < keys.length; i2++) {
        let key = keys[i2], isOptional = !schema.required || schema.required && !schema.required.includes(key) || Array.isArray(schema.properties[key].anyOf), name = joinProperty(property, key, instruction.parentIsOptional);
        if (isOptional) {
          let index = instruction.array;
          if (property.startsWith("ar")) {
            let dotIndex = name.indexOf("."), refName;
            if (dotIndex >= 0)
              refName = name.slice(dotIndex);
            else
              refName = name.slice(property.length);
            if (refName.startsWith("?."))
              if (refName.charAt(2) === "[")
                refName = refName.slice(2);
              else
                refName = refName.slice(1);
            let array = instruction.optionalsInArray;
            if (array[index])
              array[index].push(refName);
            else
              array[index] = [refName];
          } else
            instruction.optionals.push(name);
        }
        let child = schema.properties[key];
        if (i2 !== 0)
          v += ",";
        v += `${encodeProperty(key)}:${isOptional ? `${name}===undefined?undefined:` : ""}${mirror(child, name, { ...instruction, recursion: instruction.recursion + 1, parentIsOptional: isOptional })}`;
      }
      v += "}";
      break;
    case "array":
      if (schema.items.type !== "object" && schema.items.type !== "array") {
        if (Array.isArray(schema.items)) {
          v = handleTuple(schema.items, property, instruction);
          break;
        } else if (isRoot && !Array.isArray(schema.items.anyOf))
          return "return v";
        else if (Kind3 in schema.items && schema.items.$ref && (schema.items[Kind3] === "Ref" || schema.items[Kind3] === "This"))
          v = mirror(deepClone(instruction.definitions[schema.items.$ref]), property, { ...instruction, parentIsOptional: !0, recursion: instruction.recursion + 1 });
        else if (!Array.isArray(schema.items.anyOf)) {
          v = property;
          break;
        }
      }
      let i = instruction.array;
      instruction.array++;
      let reference = property;
      if (isRoot)
        v = `const ar${i}v=new Array(${property}.length);`;
      else
        reference = `ar${i}s`, v = `((${reference})=>{const ar${i}v=new Array(${reference}.length);`;
      v += `for(let i=0;i<${reference}.length;i++){const ar${i}p=${reference}[i];ar${i}v[i]=${mirror(schema.items, `ar${i}p`, instruction)}`;
      let optionals = instruction.optionalsInArray[i + 1];
      if (optionals)
        for (let oi = 0;oi < optionals.length; oi++) {
          let target = `ar${i}v[i]${optionals[oi]}`;
          v += `;if(${target}===undefined)delete ${target}`;
        }
      if (v += "}", !isRoot)
        v += `return ar${i}v})(${property})`;
      break;
    default:
      if (schema.$ref && schema.$ref in instruction.definitions)
        return mirror(instruction.definitions[schema.$ref], property, instruction);
      if (Array.isArray(schema.anyOf)) {
        v = handleUnion(schema.anyOf, property, instruction);
        break;
      }
      v = sanitize(property, instruction.sanitize?.length, schema);
      break;
  }
  if (!isRoot)
    return v;
  if (schema.type === "array")
    v = `${v}const x=ar0v;`;
  else
    v = `const x=${v}
`;
  for (let i = 0;i < instruction.optionals.length; i++) {
    let key = instruction.optionals[i], prop = key.slice(1);
    if (v += `if(${key}===undefined`, instruction.unionKeys[key])
      v += `||x${prop}===undefined`;
    let shouldQuestion = prop.charCodeAt(0) !== 63 && schema.type !== "array";
    v += `)delete x${shouldQuestion ? prop.charCodeAt(0) === 91 ? "?." : "?" : ""}${prop}
`;
  }
  return `${v}return x`;
}, createMirror = (schema, { TypeCompiler: TypeCompiler22, modules, definitions, sanitize: sanitize2, recursionLimit = 8, removeUnknownUnionType = !1 } = {}) => {
  let unions = [];
  if (typeof sanitize2 === "function")
    sanitize2 = [sanitize2];
  let f = mirror(schema, "v", { optionals: [], optionalsInArray: [], array: 0, parentIsOptional: !1, unions, unionKeys: {}, TypeCompiler: TypeCompiler22, modules, definitions: definitions ?? modules?.$defs ?? {}, sanitize: sanitize2, recursion: 0, recursionLimit, removeUnknownUnionType });
  if (!unions.length && !sanitize2?.length)
    return Function("v", f);
  let hof;
  if (sanitize2?.length) {
    hof = {};
    for (let i = 0;i < sanitize2.length; i++)
      hof[`h${i}`] = sanitize2[i];
  }
  return Function("d", `return function mirror(v){${f}}`)({ unions, ...hof });
}, isOptional = (schema) => {
  if (!schema)
    return !1;
  if (schema?.[Kind] === "Import" && schema.References)
    return schema.References().some(isOptional);
  if (schema.schema)
    schema = schema.schema;
  return !!schema && OptionalKind in schema;
}, hasAdditionalProperties = (_schema) => {
  if (!_schema)
    return !1;
  let schema = _schema?.schema ?? _schema;
  if (schema[Kind] === "Import" && _schema.References)
    return _schema.References().some(hasAdditionalProperties);
  if (schema.anyOf)
    return schema.anyOf.some(hasAdditionalProperties);
  if (schema.someOf)
    return schema.someOf.some(hasAdditionalProperties);
  if (schema.allOf)
    return schema.allOf.some(hasAdditionalProperties);
  if (schema.not)
    return schema.not.some(hasAdditionalProperties);
  if (schema.type === "object") {
    let properties = schema.properties;
    if ("additionalProperties" in schema)
      return schema.additionalProperties;
    if ("patternProperties" in schema)
      return !1;
    for (let key of Object.keys(properties)) {
      let property = properties[key];
      if (property.type === "object") {
        if (hasAdditionalProperties(property))
          return !0;
      } else if (property.anyOf) {
        for (let i = 0;i < property.anyOf.length; i++)
          if (hasAdditionalProperties(property.anyOf[i]))
            return !0;
      }
      return property.additionalProperties;
    }
    return !1;
  }
  if (schema.type === "array" && schema.items && !Array.isArray(schema.items))
    return hasAdditionalProperties(schema.items);
  return !1;
}, hasType = (type, schema) => {
  if (!schema)
    return !1;
  if (Kind in schema && schema[Kind] === type)
    return !0;
  if (schema.type === "object") {
    let properties = schema.properties;
    if (!properties)
      return !1;
    for (let key of Object.keys(properties)) {
      let property = properties[key];
      if (property.type === "object") {
        if (hasType(type, property))
          return !0;
      } else if (property.anyOf) {
        for (let i = 0;i < property.anyOf.length; i++)
          if (hasType(type, property.anyOf[i]))
            return !0;
      }
      if (Kind in property && property[Kind] === type)
        return !0;
    }
    return !1;
  }
  return !!schema.properties && Kind in schema.properties && schema.properties[Kind] === type;
}, hasElysiaMeta = (meta, _schema) => {
  if (!_schema)
    return !1;
  let schema = _schema?.schema ?? _schema;
  if (schema.elysiaMeta === meta)
    return !0;
  if (schema[Kind] === "Import" && _schema.References)
    return _schema.References().some((schema2) => hasElysiaMeta(meta, schema2));
  if (schema.anyOf)
    return schema.anyOf.some((schema2) => hasElysiaMeta(meta, schema2));
  if (schema.someOf)
    return schema.someOf.some((schema2) => hasElysiaMeta(meta, schema2));
  if (schema.allOf)
    return schema.allOf.some((schema2) => hasElysiaMeta(meta, schema2));
  if (schema.not)
    return schema.not.some((schema2) => hasElysiaMeta(meta, schema2));
  if (schema.type === "object") {
    let properties = schema.properties;
    for (let key of Object.keys(properties)) {
      let property = properties[key];
      if (property.type === "object") {
        if (hasElysiaMeta(meta, property))
          return !0;
      } else if (property.anyOf) {
        for (let i = 0;i < property.anyOf.length; i++)
          if (hasElysiaMeta(meta, property.anyOf[i]))
            return !0;
      }
      return schema.elysiaMeta === meta;
    }
    return !1;
  }
  if (schema.type === "array" && schema.items && !Array.isArray(schema.items))
    return hasElysiaMeta(meta, schema.items);
  return !1;
}, hasProperty = (expectedProperty, _schema) => {
  if (!_schema)
    return;
  let schema = _schema.schema ?? _schema;
  if (schema[Kind] === "Import" && _schema.References)
    return _schema.References().some((schema2) => hasProperty(expectedProperty, schema2));
  if (schema.type === "object") {
    let properties = schema.properties;
    if (!properties)
      return !1;
    for (let key of Object.keys(properties)) {
      let property = properties[key];
      if (expectedProperty in property)
        return !0;
      if (property.type === "object") {
        if (hasProperty(expectedProperty, property))
          return !0;
      } else if (property.anyOf) {
        for (let i = 0;i < property.anyOf.length; i++)
          if (hasProperty(expectedProperty, property.anyOf[i]))
            return !0;
      }
    }
    return !1;
  }
  return expectedProperty in schema;
}, hasRef = (schema) => {
  if (!schema)
    return !1;
  if (schema.oneOf) {
    for (let i = 0;i < schema.oneOf.length; i++)
      if (hasRef(schema.oneOf[i]))
        return !0;
  }
  if (schema.anyOf) {
    for (let i = 0;i < schema.anyOf.length; i++)
      if (hasRef(schema.anyOf[i]))
        return !0;
  }
  if (schema.oneOf) {
    for (let i = 0;i < schema.oneOf.length; i++)
      if (hasRef(schema.oneOf[i]))
        return !0;
  }
  if (schema.allOf) {
    for (let i = 0;i < schema.allOf.length; i++)
      if (hasRef(schema.allOf[i]))
        return !0;
  }
  if (schema.not && hasRef(schema.not))
    return !0;
  if (schema.type === "object" && schema.properties) {
    let properties = schema.properties;
    for (let key of Object.keys(properties)) {
      let property = properties[key];
      if (hasRef(property))
        return !0;
      if (property.type === "array" && property.items && hasRef(property.items))
        return !0;
    }
  }
  if (schema.type === "array" && schema.items && hasRef(schema.items))
    return !0;
  return schema[Kind] === "Ref" && "$ref" in schema;
}, hasTransform = (schema) => {
  if (!schema)
    return !1;
  if (schema.$ref && schema.$defs && schema.$ref in schema.$defs && hasTransform(schema.$defs[schema.$ref]))
    return !0;
  if (schema.oneOf) {
    for (let i = 0;i < schema.oneOf.length; i++)
      if (hasTransform(schema.oneOf[i]))
        return !0;
  }
  if (schema.anyOf) {
    for (let i = 0;i < schema.anyOf.length; i++)
      if (hasTransform(schema.anyOf[i]))
        return !0;
  }
  if (schema.allOf) {
    for (let i = 0;i < schema.allOf.length; i++)
      if (hasTransform(schema.allOf[i]))
        return !0;
  }
  if (schema.not && hasTransform(schema.not))
    return !0;
  if (schema.type === "object" && schema.properties) {
    let properties = schema.properties;
    for (let key of Object.keys(properties)) {
      let property = properties[key];
      if (hasTransform(property))
        return !0;
      if (property.type === "array" && property.items && hasTransform(property.items))
        return !0;
    }
  }
  if (schema.type === "array" && schema.items && hasTransform(schema.items))
    return !0;
  return TransformKind in schema;
}, replaceSchemaType = (schema, options, _config = {}) => {
  let config = _config;
  if (config.root = !0, !Array.isArray(options))
    return options.original = schema, _replaceSchemaType(schema, options, config);
  for (let option of options)
    option.original = schema, schema = _replaceSchemaType(schema, option, config);
  return schema;
}, _replaceSchemaType = (schema, options, config) => {
  if (!schema)
    return schema;
  let root = config.root;
  if (options.onlyFirst && schema.type === options.onlyFirst)
    return options.to(schema) ?? schema;
  if (options.untilObjectFound && !root && schema.type === "object")
    return schema;
  let fromSymbol = options.from[Kind];
  if (schema.oneOf) {
    for (let i = 0;i < schema.oneOf.length; i++)
      schema.oneOf[i] = _replaceSchemaType(schema.oneOf[i], options, config);
    return schema;
  }
  if (schema.anyOf) {
    for (let i = 0;i < schema.anyOf.length; i++)
      schema.anyOf[i] = _replaceSchemaType(schema.anyOf[i], options, config);
    return schema;
  }
  if (schema.allOf) {
    for (let i = 0;i < schema.allOf.length; i++)
      schema.allOf[i] = _replaceSchemaType(schema.allOf[i], options, config);
    return schema;
  }
  if (schema.not)
    return _replaceSchemaType(schema.not, options, config);
  let isRoot = root && !!options.excludeRoot;
  if (schema[Kind] === fromSymbol) {
    let { anyOf, oneOf, allOf, not, properties: properties2, items, ...rest } = schema, to = options.to(rest);
    if (!to)
      return schema;
    let transform, composeProperties = (schema2) => {
      let v = _composeProperties(schema2);
      if (v.$id)
        delete v.$id;
      return v;
    }, _composeProperties = (v) => {
      if (properties2 && v.type === "object") {
        let newProperties = {};
        for (let [key, value2] of Object.entries(properties2))
          newProperties[key] = _replaceSchemaType(value2, options, { ...config, root: !1 });
        return { ...rest, ...v, properties: newProperties };
      }
      if (items && v.type === "array")
        return { ...rest, ...v, items: _replaceSchemaType(items, options, { ...config, root: !1 }) };
      let value = { ...rest, ...v };
      if (delete value.required, properties2 && v.type === "string" && v.format === "ObjectString" && v.default === "{}")
        transform = t.ObjectString(properties2, rest), value.properties = properties2;
      else if (items && v.type === "string" && v.format === "ArrayString" && v.default === "[]")
        transform = t.ArrayString(items, rest), value.items = items;
      return value;
    };
    if (isRoot) {
      if (properties2) {
        let newProperties = {};
        for (let [key, value] of Object.entries(properties2))
          newProperties[key] = _replaceSchemaType(value, options, { ...config, root: !1 });
        return { ...rest, properties: newProperties };
      } else if (items?.map)
        return { ...rest, items: items.map((v) => _replaceSchemaType(v, options, { ...config, root: !1 })) };
      return rest;
    }
    if (to.anyOf)
      for (let i = 0;i < to.anyOf.length; i++)
        to.anyOf[i] = composeProperties(to.anyOf[i]);
    else if (to.oneOf)
      for (let i = 0;i < to.oneOf.length; i++)
        to.oneOf[i] = composeProperties(to.oneOf[i]);
    else if (to.allOf)
      for (let i = 0;i < to.allOf.length; i++)
        to.allOf[i] = composeProperties(to.allOf[i]);
    else if (to.not)
      to.not = composeProperties(to.not);
    if (transform)
      to[TransformKind] = transform[TransformKind];
    if (to.anyOf || to.oneOf || to.allOf || to.not)
      return to;
    if (properties2) {
      let newProperties = {};
      for (let [key, value] of Object.entries(properties2))
        newProperties[key] = _replaceSchemaType(value, options, { ...config, root: !1 });
      return { ...rest, ...to, properties: newProperties };
    } else if (items?.map)
      return { ...rest, ...to, items: items.map((v) => _replaceSchemaType(v, options, { ...config, root: !1 })) };
    return { ...rest, ...to };
  }
  let properties = schema?.properties;
  if (properties && root && options.rootOnly !== !0)
    for (let [key, value] of Object.entries(properties))
      switch (value[Kind]) {
        case fromSymbol:
          let { anyOf, oneOf, allOf, not, type, ...rest } = value, to = options.to(rest);
          if (!to)
            return schema;
          if (to.anyOf)
            for (let i = 0;i < to.anyOf.length; i++)
              to.anyOf[i] = { ...rest, ...to.anyOf[i] };
          else if (to.oneOf)
            for (let i = 0;i < to.oneOf.length; i++)
              to.oneOf[i] = { ...rest, ...to.oneOf[i] };
          else if (to.allOf)
            for (let i = 0;i < to.allOf.length; i++)
              to.allOf[i] = { ...rest, ...to.allOf[i] };
          else if (to.not)
            to.not = { ...rest, ...to.not };
          properties[key] = { ...rest, ..._replaceSchemaType(rest, options, { ...config, root: !1 }) };
          break;
        case "Object":
        case "Union":
          properties[key] = _replaceSchemaType(value, options, { ...config, root: !1 });
          break;
        default:
          if (Array.isArray(value.items))
            for (let i = 0;i < value.items.length; i++)
              value.items[i] = _replaceSchemaType(value.items[i], options, { ...config, root: !1 });
          else if (value.anyOf || value.oneOf || value.allOf || value.not)
            properties[key] = _replaceSchemaType(value, options, { ...config, root: !1 });
          else if (value.type === "array")
            value.items = _replaceSchemaType(value.items, options, { ...config, root: !1 });
          break;
      }
  if (schema.type === "array" && schema.items)
    if (Array.isArray(schema.items))
      schema.items = schema.items.map((item) => _replaceSchemaType(item, options, { ...config, root: !1 }));
    else
      schema.items = _replaceSchemaType(schema.items, options, { ...config, root: !1 });
  return schema;
}, createCleaner = (schema) => (value) => {
  if (typeof value === "object")
    try {
      return Clean(schema, value);
    } catch {}
  return value;
}, getSchemaValidator = (s, { models = {}, dynamic = !1, modules, normalize = !1, additionalProperties = !1, forceAdditionalProperties = !1, coerce = !1, additionalCoerce = [], validators, sanitize: sanitize2 } = {}) => {
  if (validators = validators?.filter((x) => x), !s) {
    if (!validators?.length)
      return;
    s = validators[0], validators = validators.slice(1);
  }
  let doesHaveRef = void 0, replaceSchema = (schema2) => {
    if (coerce)
      return replaceSchemaType(schema2, [{ from: t.Number(), to: (options) => t.Numeric(options), untilObjectFound: !0 }, { from: t.Boolean(), to: (options) => t.BooleanString(options), untilObjectFound: !0 }, ...Array.isArray(additionalCoerce) ? additionalCoerce : [additionalCoerce]]);
    return replaceSchemaType(schema2, additionalCoerce);
  }, mapSchema = (s2) => {
    if (s2 && typeof s2 !== "string" && "~standard" in s2)
      return s2;
    if (!s2)
      return;
    let schema2;
    if (typeof s2 !== "string")
      schema2 = s2;
    else if (schema2 = modules && s2 in modules.$defs ? modules.Import(s2) : models[s2], !schema2)
      return;
    if (Kind in schema2) {
      if (schema2[Kind] === "Import") {
        if (!hasRef(schema2.$defs[schema2.$ref])) {
          if (schema2 = schema2.$defs[schema2.$ref], coerce || additionalCoerce)
            schema2 = replaceSchema(schema2);
        }
      } else if (hasRef(schema2)) {
        let id = randomId();
        schema2 = t.Module({ ...modules?.$defs, [id]: schema2 }).Import(id);
      } else if (coerce || additionalCoerce)
        schema2 = replaceSchema(schema2);
    }
    return schema2;
  }, schema = mapSchema(s), _validators = validators;
  if ("~standard" in schema || validators?.length && validators.some((x) => x && typeof x !== "string" && ("~standard" in x))) {
    let typeboxSubValidator = (schema2) => {
      let mirror2;
      if (normalize === !0 || normalize === "exactMirror")
        try {
          mirror2 = createMirror(schema2, { TypeCompiler, sanitize: sanitize2?.(), modules });
        } catch {
          console.warn("Failed to create exactMirror. Please report the following code to https://github.com/elysiajs/elysia/issues"), console.warn(schema2), mirror2 = createCleaner(schema2);
        }
      let vali = getSchemaValidator(schema2, { models, modules, dynamic, normalize, additionalProperties: !0, forceAdditionalProperties: !0, coerce, additionalCoerce });
      return vali.Decode = mirror2, (v) => {
        if (vali.Check(v))
          return { value: vali.Decode(v) };
        else
          return { issues: [...vali.Errors(v)] };
      };
    }, mainCheck = schema["~standard"] ? schema["~standard"].validate : typeboxSubValidator(schema), checkers = [];
    if (validators?.length)
      for (let validator2 of validators) {
        if (!validator2)
          continue;
        if (typeof validator2 === "string")
          continue;
        if (validator2?.["~standard"]) {
          checkers.push(validator2["~standard"]);
          continue;
        }
        if (Kind in validator2) {
          checkers.push(typeboxSubValidator(validator2));
          continue;
        }
      }
    async function Check2(value) {
      let v = mainCheck(value);
      if (v instanceof Promise)
        v = await v;
      if (v.issues)
        return v;
      let values = [];
      if (v && typeof v === "object")
        values.push(v.value);
      for (let i = 0;i < checkers.length; i++) {
        if (v = checkers[i].validate(value), v instanceof Promise)
          v = await v;
        if (v.issues)
          return v;
        if (v && typeof v === "object")
          values.push(v.value);
      }
      if (!values.length)
        return { value: v };
      if (values.length === 1)
        return { value: values[0] };
      if (values.length === 2)
        return { value: mergeDeep(values[0], values[1]) };
      let newValue = mergeDeep(values[0], values[1]);
      for (let i = 2;i < values.length; i++)
        newValue = mergeDeep(newValue, values[i]);
      return { value: newValue };
    }
    let validator = { provider: "standard", schema, references: "", checkFunc: () => {}, code: "", Check: Check2, Errors: (value) => Check2(value)?.then?.((x) => x?.issues), Code: () => "", Decode: Check2, Encode: (value) => value, hasAdditionalProperties: !1, hasDefault: !1, isOptional: !1, hasTransform: !1, hasRef: !1 };
    return validator.parse = (v) => {
      try {
        return validator.Decode(validator.Clean?.(v) ?? v);
      } catch (error) {
        throw [...validator.Errors(v)].map(mapValueError);
      }
    }, validator.safeParse = (v) => {
      try {
        return { success: !0, data: validator.Decode(validator.Clean?.(v) ?? v), error: null };
      } catch (error) {
        let errors = [...compiled.Errors(v)].map(mapValueError);
        return { success: !1, data: null, error: errors[0]?.summary, errors };
      }
    }, validator;
  } else if (validators?.length) {
    let hasAdditional = !1, validators2 = _validators, { schema: mergedObjectSchema, notObjects } = mergeObjectSchemas([schema, ...validators2.map(mapSchema)]);
    if (notObjects) {
      if (schema = t.Intersect([...mergedObjectSchema ? [mergedObjectSchema] : [], ...notObjects.map((x) => {
        let schema2 = mapSchema(x);
        if (schema2.type === "object" && "additionalProperties" in schema2) {
          if (!hasAdditional && schema2.additionalProperties === !1)
            hasAdditional = !0;
          delete schema2.additionalProperties;
        }
        return schema2;
      })]), schema.type === "object" && hasAdditional)
        schema.additionalProperties = !1;
    }
  } else if (schema.type === "object" && (("additionalProperties" in schema) === !1 || forceAdditionalProperties))
    schema.additionalProperties = additionalProperties;
  else
    schema = replaceSchemaType(schema, { onlyFirst: "object", from: t.Object({}), to({ properties, ...options }) {
      if (!properties)
        return;
      if ("additionalProperties" in schema)
        return;
      return t.Object(properties, { ...options, additionalProperties: !1 });
    } });
  if (dynamic)
    if (Kind in schema) {
      let validator = { provider: "typebox", schema, references: "", checkFunc: () => {}, code: "", Check: (value) => Check(schema, value), Errors: (value) => Errors(schema, value), Code: () => "", Clean: createCleaner(schema), Decode: (value) => Decode(schema, value), Encode: (value) => Encode(schema, value), get hasAdditionalProperties() {
        if ("~hasAdditionalProperties" in this)
          return this["~hasAdditionalProperties"];
        return this["~hasAdditionalProperties"] = hasAdditionalProperties(schema);
      }, get hasDefault() {
        if ("~hasDefault" in this)
          return this["~hasDefault"];
        return this["~hasDefault"] = hasProperty("default", schema);
      }, get isOptional() {
        if ("~isOptional" in this)
          return this["~isOptional"];
        return this["~isOptional"] = isOptional(schema);
      }, get hasTransform() {
        if ("~hasTransform" in this)
          return this["~hasTransform"];
        return this["~hasTransform"] = hasTransform(schema);
      }, "~hasRef": doesHaveRef, get hasRef() {
        if ("~hasRef" in this)
          return this["~hasRef"];
        return this["~hasRef"] = hasTransform(schema);
      } };
      if (schema.config) {
        if (validator.config = schema.config, validator?.schema?.config)
          delete validator.schema.config;
      }
      if (normalize && schema.additionalProperties === !1)
        if (normalize === !0 || normalize === "exactMirror")
          try {
            validator.Clean = createMirror(schema, { TypeCompiler, sanitize: sanitize2?.(), modules });
          } catch {
            console.warn("Failed to create exactMirror. Please report the following code to https://github.com/elysiajs/elysia/issues"), console.warn(schema), validator.Clean = createCleaner(schema);
          }
        else
          validator.Clean = createCleaner(schema);
      return validator.parse = (v) => {
        try {
          return validator.Decode(validator.Clean?.(v) ?? v);
        } catch (error) {
          throw [...validator.Errors(v)].map(mapValueError);
        }
      }, validator.safeParse = (v) => {
        try {
          return { success: !0, data: validator.Decode(validator.Clean?.(v) ?? v), error: null };
        } catch (error) {
          let errors = [...compiled.Errors(v)].map(mapValueError);
          return { success: !1, data: null, error: errors[0]?.summary, errors };
        }
      }, validator;
    } else {
      let validator = { provider: "standard", schema, references: "", checkFunc: () => {}, code: "", Check: (v) => schema["~standard"].validate(v), Errors(value) {
        let response = schema["~standard"].validate(value);
        if (response instanceof Promise)
          throw Error("Async validation is not supported in non-dynamic schema");
        return response.issues;
      }, Code: () => "", Decode(value) {
        let response = schema["~standard"].validate(value);
        if (response instanceof Promise)
          throw Error("Async validation is not supported in non-dynamic schema");
        return response;
      }, Encode: (value) => value, hasAdditionalProperties: !1, hasDefault: !1, isOptional: !1, hasTransform: !1, hasRef: !1 };
      return validator.parse = (v) => {
        try {
          return validator.Decode(validator.Clean?.(v) ?? v);
        } catch (error) {
          throw [...validator.Errors(v)].map(mapValueError);
        }
      }, validator.safeParse = (v) => {
        try {
          return { success: !0, data: validator.Decode(validator.Clean?.(v) ?? v), error: null };
        } catch (error) {
          let errors = [...compiled.Errors(v)].map(mapValueError);
          return { success: !1, data: null, error: errors[0]?.summary, errors };
        }
      }, validator;
    }
  let compiled;
  if (Kind in schema) {
    if (compiled = TypeCompiler.Compile(schema, Object.values(models).filter((x) => (Kind in x))), compiled.provider = "typebox", schema.config) {
      if (compiled.config = schema.config, compiled?.schema?.config)
        delete compiled.schema.config;
    }
    if (normalize === !0 || normalize === "exactMirror")
      try {
        compiled.Clean = createMirror(schema, { TypeCompiler, sanitize: sanitize2?.(), modules });
      } catch (error) {
        console.warn("Failed to create exactMirror. Please report the following code to https://github.com/elysiajs/elysia/issues"), console.dir(schema, { depth: null }), compiled.Clean = createCleaner(schema);
      }
    else if (normalize === "typebox")
      compiled.Clean = createCleaner(schema);
  } else
    compiled = { provider: "standard", schema, references: "", checkFunc(value) {
      let response = schema["~standard"].validate(value);
      if (response instanceof Promise)
        throw Error("Async validation is not supported in non-dynamic schema");
      return response;
    }, code: "", Check: (v) => schema["~standard"].validate(v), Errors(value) {
      let response = schema["~standard"].validate(value);
      if (response instanceof Promise)
        throw Error("Async validation is not supported in non-dynamic schema");
      return response.issues;
    }, Code: () => "", Decode(value) {
      let response = schema["~standard"].validate(value);
      if (response instanceof Promise)
        throw Error("Async validation is not supported in non-dynamic schema");
      return response;
    }, Encode: (value) => value, hasAdditionalProperties: !1, hasDefault: !1, isOptional: !1, hasTransform: !1, hasRef: !1 };
  if (compiled.parse = (v) => {
    try {
      return compiled.Decode(compiled.Clean?.(v) ?? v);
    } catch (error) {
      throw [...compiled.Errors(v)].map(mapValueError);
    }
  }, compiled.safeParse = (v) => {
    try {
      return { success: !0, data: compiled.Decode(compiled.Clean?.(v) ?? v), error: null };
    } catch (error) {
      let errors = [...compiled.Errors(v)].map(mapValueError);
      return { success: !1, data: null, error: errors[0]?.summary, errors };
    }
  }, Kind in schema)
    Object.assign(compiled, { get hasAdditionalProperties() {
      if ("~hasAdditionalProperties" in this)
        return this["~hasAdditionalProperties"];
      return this["~hasAdditionalProperties"] = hasAdditionalProperties(compiled);
    }, get hasDefault() {
      if ("~hasDefault" in this)
        return this["~hasDefault"];
      return this["~hasDefault"] = hasProperty("default", compiled);
    }, get isOptional() {
      if ("~isOptional" in this)
        return this["~isOptional"];
      return this["~isOptional"] = isOptional(compiled);
    }, get hasTransform() {
      if ("~hasTransform" in this)
        return this["~hasTransform"];
      return this["~hasTransform"] = hasTransform(schema);
    }, get hasRef() {
      if ("~hasRef" in this)
        return this["~hasRef"];
      return this["~hasRef"] = hasRef(schema);
    }, "~hasRef": doesHaveRef });
  return compiled;
}, isUnion = (schema) => schema[Kind] === "Union" || !schema.schema && !!schema.anyOf, mergeObjectSchemas = (schemas) => {
  if (schemas.length === 0)
    return { schema: void 0, notObjects: [] };
  if (schemas.length === 1)
    return schemas[0].type === "object" ? { schema: schemas[0], notObjects: [] } : { schema: void 0, notObjects: schemas };
  let newSchema, notObjects = [], additionalPropertiesIsTrue = !1, additionalPropertiesIsFalse = !1;
  for (let schema of schemas) {
    if (schema.type !== "object") {
      notObjects.push(schema);
      continue;
    }
    if ("additionalProperties" in schema) {
      if (schema.additionalProperties === !0)
        additionalPropertiesIsTrue = !0;
      else if (schema.additionalProperties === !1)
        additionalPropertiesIsFalse = !0;
    }
    if (!newSchema) {
      newSchema = schema;
      continue;
    }
    newSchema = { ...newSchema, ...schema, properties: { ...newSchema.properties, ...schema.properties }, required: [...newSchema?.required ?? [], ...schema.required ?? []] };
  }
  if (newSchema) {
    if (newSchema.required)
      newSchema.required = [...new Set(newSchema.required)];
    if (additionalPropertiesIsFalse)
      newSchema.additionalProperties = !1;
    else if (additionalPropertiesIsTrue)
      newSchema.additionalProperties = !0;
  }
  return { schema: newSchema, notObjects };
}, getResponseSchemaValidator = (s, { models = {}, modules, dynamic = !1, normalize = !1, additionalProperties = !1, validators = [], sanitize: sanitize2 }) => {
  if (validators = validators.filter((x) => x), !s) {
    if (!validators?.length)
      return;
    s = validators[0], validators = validators.slice(1);
  }
  let maybeSchemaOrRecord;
  if (typeof s !== "string")
    maybeSchemaOrRecord = s;
  else if (maybeSchemaOrRecord = modules && s in modules.$defs ? modules.Import(s) : models[s], !maybeSchemaOrRecord)
    return;
  if (!maybeSchemaOrRecord)
    return;
  if (Kind in maybeSchemaOrRecord || "~standard" in maybeSchemaOrRecord)
    return { 200: getSchemaValidator(maybeSchemaOrRecord, { modules, models, additionalProperties, dynamic, normalize, coerce: !1, additionalCoerce: [], validators: validators.map((x) => x[200]), sanitize: sanitize2 }) };
  let record = {};
  return Object.keys(maybeSchemaOrRecord).forEach((status2) => {
    if (isNaN(+status2))
      return;
    let maybeNameOrSchema = maybeSchemaOrRecord[+status2];
    if (typeof maybeNameOrSchema === "string") {
      if (maybeNameOrSchema in models) {
        let schema = models[maybeNameOrSchema];
        if (!schema)
          return;
        record[+status2] = Kind in schema || "~standard" in schema ? getSchemaValidator(schema, { modules, models, additionalProperties, dynamic, normalize, coerce: !1, additionalCoerce: [], validators: validators.map((x) => x[+status2]), sanitize: sanitize2 }) : schema;
      }
      return;
    }
    record[+status2] = Kind in maybeNameOrSchema || "~standard" in maybeNameOrSchema ? getSchemaValidator(maybeNameOrSchema, { modules, models, additionalProperties, dynamic, normalize, coerce: !1, additionalCoerce: [], validators: validators.map((x) => x[+status2]), sanitize: sanitize2 }) : maybeNameOrSchema;
  }), record;
}, _stringToStructureCoercions, stringToStructureCoercions = () => {
  if (!_stringToStructureCoercions)
    _stringToStructureCoercions = [{ from: t.Object({}), to: () => t.ObjectString({}), excludeRoot: !0 }, { from: t.Array(t.Any()), to: () => t.ArrayString(t.Any()) }];
  return _stringToStructureCoercions;
}, _queryCoercions, queryCoercions = () => {
  if (!_queryCoercions)
    _queryCoercions = [{ from: t.Object({}), to: () => t.ObjectString({}), excludeRoot: !0 }, { from: t.Array(t.Any()), to: () => t.ArrayQuery(t.Any()) }];
  return _queryCoercions;
}, _coercePrimitiveRoot, coercePrimitiveRoot = () => {
  if (!_coercePrimitiveRoot)
    _coercePrimitiveRoot = [{ from: t.Number(), to: (options) => t.Numeric(options), rootOnly: !0 }, { from: t.Boolean(), to: (options) => t.BooleanString(options), rootOnly: !0 }];
  return _coercePrimitiveRoot;
}, getCookieValidator = ({ validator, modules, defaultConfig = {}, config, dynamic, normalize = !1, models, validators, sanitize: sanitize2 }) => {
  let cookieValidator = validator?.provider ? validator : getSchemaValidator(validator, { modules, dynamic, models, normalize, additionalProperties: !0, coerce: !0, additionalCoerce: stringToStructureCoercions(), validators, sanitize: sanitize2 });
  if (cookieValidator)
    cookieValidator.config = mergeCookie(cookieValidator.config, config);
  else
    cookieValidator = getSchemaValidator(t.Cookie(t.Any()), { modules, dynamic, models, additionalProperties: !0, validators, sanitize: sanitize2 }), cookieValidator.config = defaultConfig;
  return cookieValidator;
}, unwrapImportSchema = (schema) => schema && schema[Kind] === "Import" && schema.$defs[schema.$ref][Kind] === "Object" ? schema.$defs[schema.$ref] : schema, allocateIf = (value, condition) => condition ? value : "", overrideUnsafeQuote = (value) => "`" + value.replace(/`/g, "\\`").replace(/\${/g, "$\\{") + "`", overrideUnsafeQuoteArrayValue = (value) => value.replace(/`/g, "\\`").replace(/\${/g, "$\\{"), defaultParsers = ["json", "text", "urlencoded", "arrayBuffer", "formdata", "application/json", "text/plain", "application/x-www-form-urlencoded", "application/octet-stream", "multipart/form-data"], createReport = ({ context = "c", trace = [], addFn }) => {
  if (!trace.length)
    return () => ({ resolveChild() {
      return () => {};
    }, resolve() {} });
  for (let i = 0;i < trace.length; i++)
    addFn(`let report${i},reportChild${i},reportErr${i},reportErrChild${i};let trace${i}=${context}[ELYSIA_TRACE]?.[${i}]??trace[${i}](${context});
`);
  return (event, { name, total = 0, alias } = {}) => {
    if (!name)
      name = "anonymous";
    let reporter = event === "error" ? "reportErr" : "report";
    for (let i = 0;i < trace.length; i++)
      if (addFn(`${alias ? "const " : ""}${alias ?? reporter}${i}=trace${i}.${event}({id,event:'${event}',name:'${name}',begin:performance.now(),total:${total}})
`), alias)
        addFn(`${reporter}${i}=${alias}${i}
`);
    return { resolve() {
      for (let i = 0;i < trace.length; i++)
        addFn(`${alias ?? reporter}${i}.resolve()
`);
    }, resolveChild(name2) {
      for (let i = 0;i < trace.length; i++)
        addFn(`${reporter}Child${i}=${reporter}${i}.resolveChild?.shift()?.({id,event:'${event}',name:'${name2}',begin:performance.now()})
`);
      return (binding) => {
        for (let i = 0;i < trace.length; i++)
          if (binding)
            addFn(`if(${binding} instanceof Error){${reporter}Child${i}?.(${binding}) }else{${reporter}Child${i}?.()}`);
          else
            addFn(`${reporter}Child${i}?.()
`);
      };
    } };
  };
}, composeCleaner = ({ schema, name, type, typeAlias = type, normalize, ignoreTryCatch = !1 }) => {
  if (!normalize || !schema.Clean)
    return "";
  if (normalize === !0 || normalize === "exactMirror") {
    if (ignoreTryCatch)
      return `${name}=validator.${typeAlias}.Clean(${name})
`;
    return `try{${name}=validator.${typeAlias}.Clean(${name})
}catch{}`;
  }
  if (normalize === "typebox")
    return `${name}=validator.${typeAlias}.Clean(${name})
`;
  return "";
}, composeValidationFactory = ({ injectResponse = "", normalize = !1, validator, encodeSchema = !1, isStaticResponse = !1, hasSanitize = !1, allowUnsafeValidationDetails = !1 }) => ({ validate: (type, value = `c.${type}`, error) => `c.set.status=422;throw new ValidationError('${type}',validator.${type},${value},${allowUnsafeValidationDetails}${error ? "," + error : ""})`, response: (name = "r") => {
  if (isStaticResponse || !validator.response)
    return "";
  let code = injectResponse + `
`;
  code += `if(${name} instanceof ElysiaCustomStatusResponse){c.set.status=${name}.code
${name}=${name}.response}if(${name} instanceof Response === false && typeof ${name}?.next !== 'function' && !(${name} instanceof ReadableStream))switch(c.set.status){`;
  for (let [status2, value] of Object.entries(validator.response)) {
    if (code += `
case ${status2}:
`, value.provider === "standard") {
      code += `let vare${status2}=validator.response[${status2}].Check(${name})
if(vare${status2} instanceof Promise)vare${status2}=await vare${status2}
if(vare${status2}.issues)throw new ValidationError('response',validator.response[${status2}],${name},${allowUnsafeValidationDetails},vare${status2}.issues)
${name}=vare${status2}.value
c.set.status=${status2}
break
`;
      continue;
    }
    let noValidate = value.schema?.noValidate === !0;
    if (!noValidate && value.schema?.$ref && value.schema?.$defs) {
      let refKey = value.schema.$ref, defKey = typeof refKey === "string" && refKey.includes("/") ? refKey.split("/").pop() : refKey;
      if (value.schema.$defs[defKey]?.noValidate === !0)
        noValidate = !0;
    }
    let appliedCleaner = noValidate || hasSanitize, clean = ({ ignoreTryCatch = !1 } = {}) => composeCleaner({ name, schema: value, type: "response", typeAlias: `response[${status2}]`, normalize, ignoreTryCatch });
    if (appliedCleaner)
      code += clean();
    let applyErrorCleaner = !appliedCleaner && normalize && !noValidate;
    if (encodeSchema && value.hasTransform && !noValidate) {
      if (code += `try{${name}=validator.response[${status2}].Encode(${name})
`, !appliedCleaner)
        code += clean({ ignoreTryCatch: !0 });
      code += `c.set.status=${status2}}catch{` + (applyErrorCleaner ? `try{
` + clean({ ignoreTryCatch: !0 }) + `${name}=validator.response[${status2}].Encode(${name})
}catch{throw new ValidationError('response',validator.response[${status2}],${name},${allowUnsafeValidationDetails})}` : `throw new ValidationError('response',validator.response[${status2}],${name}),${allowUnsafeValidationDetails}`) + "}";
    } else {
      if (!appliedCleaner)
        code += clean();
      if (!noValidate)
        code += `if(validator.response[${status2}].Check(${name})===false)throw new ValidationError('response',validator.response[${status2}],${name},${allowUnsafeValidationDetails})
c.set.status=${status2}
`;
    }
    code += `break
`;
  }
  return code + "}";
} }), isAsyncName = (v) => (v?.fn ?? v).constructor.name === "AsyncFunction", matchResponseClone = /=>\s?response\.clone\(/, matchFnReturn = /(?:return|=>)\s?\S+\(|a(?:sync|wait)/, isAsync = (v) => {
  let isObject2 = typeof v === "object";
  if (isObject2 && v.isAsync !== void 0)
    return v.isAsync;
  let fn = isObject2 ? v.fn : v;
  if (fn.constructor.name === "AsyncFunction")
    return !0;
  let literal = fn.toString();
  if (matchResponseClone.test(literal)) {
    if (isObject2)
      v.isAsync = !1;
    return !1;
  }
  let result = matchFnReturn.test(literal);
  if (isObject2)
    v.isAsync = result;
  return result;
}, hasReturn = (v) => {
  let isObject2 = typeof v === "object";
  if (isObject2 && v.hasReturn !== void 0)
    return v.hasReturn;
  let fnLiteral = isObject2 ? v.fn.toString() : typeof v === "string" ? v.toString() : v, parenthesisEnd = fnLiteral.indexOf(")");
  if (fnLiteral.charCodeAt(parenthesisEnd + 2) === 61 && fnLiteral.charCodeAt(parenthesisEnd + 5) !== 123) {
    if (isObject2)
      v.hasReturn = !0;
    return !0;
  }
  let result = fnLiteral.includes("return");
  if (isObject2)
    v.hasReturn = result;
  return result;
}, isGenerator = (v) => {
  let fn = v?.fn ?? v;
  return fn.constructor.name === "AsyncGeneratorFunction" || fn.constructor.name === "GeneratorFunction";
}, coerceTransformDecodeError = (fnLiteral, type, allowUnsafeValidationDetails = !1, value = `c.${type}`) => `try{${fnLiteral}}catch(error){if(error.constructor.name === 'TransformDecodeError'){c.set.status=422
throw error.error ?? new ValidationError('${type}',validator.${type},${value},${allowUnsafeValidationDetails})}}`, composeHandler = ({ app, path, method, hooks, validator, handler, allowMeta = !1, inference }) => {
  let adapter = app["~adapter"].composeHandler, adapterHandler = app["~adapter"].handler, isHandleFn = typeof handler === "function";
  if (!isHandleFn) {
    handler = adapterHandler.mapResponse(handler, { headers: app.setHeaders ?? {} });
    let isResponse = handler instanceof Response || handler?.constructor?.name === "Response" && typeof handler?.clone === "function";
    if (hooks.parse?.length && hooks.transform?.length && hooks.beforeHandle?.length && hooks.afterHandle?.length) {
      if (isResponse)
        return Function("a", `"use strict";
return function(){return a.clone()}`)(handler);
      return Function("a", `"use strict";
return function(){return a}`)(handler);
    }
    if (isResponse) {
      let response = handler;
      handler = () => response.clone();
    }
  }
  let handle = isHandleFn ? "handler(c)" : "handler", hasTrace = !!hooks.trace?.length, fnLiteral = "";
  if (inference = sucrose(Object.assign({ handler }, hooks), inference, app.config.sucrose), adapter.declare) {
    let literal = adapter.declare(inference);
    if (literal)
      fnLiteral += literal;
  }
  if (inference.server)
    fnLiteral += `Object.defineProperty(c,'server',{get:function(){return getServer()}})
`;
  validator.createBody?.(), validator.createQuery?.(), validator.createHeaders?.(), validator.createParams?.(), validator.createCookie?.(), validator.createResponse?.();
  let hasValidation = !!validator.body || !!validator.headers || !!validator.params || !!validator.query || !!validator.cookie || !!validator.response, hasQuery = inference.query || !!validator.query, requestNoBody = hooks.parse?.length === 1 && hooks.parse[0].fn === "none", hasBody = method !== "" && method !== "GET" && method !== "HEAD" && (inference.body || !!validator.body || !!hooks.parse?.length) && !requestNoBody, defaultHeaders = app.setHeaders, hasDefaultHeaders = defaultHeaders && !!Object.keys(defaultHeaders).length, hasHeaders = inference.headers || !!validator.headers || adapter.preferWebstandardHeaders !== !0 && inference.body, hasCookie = inference.cookie || !!validator.cookie, cookieMeta = validator.cookie?.config ? mergeCookie(validator?.cookie?.config, app.config.cookie) : app.config.cookie, _encodeCookie = "", encodeCookie = () => {
    if (_encodeCookie)
      return _encodeCookie;
    if (cookieMeta?.sign) {
      if (!cookieMeta.secrets)
        throw Error(`t.Cookie required secret which is not set in (${method}) ${path}.`);
      let secret = !cookieMeta.secrets ? void 0 : typeof cookieMeta.secrets === "string" ? cookieMeta.secrets : cookieMeta.secrets[0];
      if (_encodeCookie += `const _setCookie = c.set.cookie
if(_setCookie){`, cookieMeta.sign === !0)
        _encodeCookie += `for(const [key, cookie] of Object.entries(_setCookie)){c.set.cookie[key].value=await signCookie(cookie.value,${!secret ? "undefined" : overrideUnsafeQuote(secret)})}`;
      else {
        if (typeof cookieMeta.sign === "string")
          cookieMeta.sign = [cookieMeta.sign];
        for (let name of cookieMeta.sign)
          _encodeCookie += `if(_setCookie[${overrideUnsafeQuote(name)}]?.value)c.set.cookie[${overrideUnsafeQuote(name)}].value=await signCookie(_setCookie[${overrideUnsafeQuote(name)}].value,${!secret ? "undefined" : overrideUnsafeQuote(secret)})
`;
      }
      _encodeCookie += `}
`;
    }
    return _encodeCookie;
  }, normalize = app.config.normalize, encodeSchema = app.config.encodeSchema, allowUnsafeValidationDetails = app.config.allowUnsafeValidationDetails, validation = composeValidationFactory({ normalize, validator, encodeSchema, isStaticResponse: handler instanceof Response, hasSanitize: !!app.config.sanitize, allowUnsafeValidationDetails });
  if (hasHeaders)
    fnLiteral += adapter.headers;
  if (hasTrace)
    fnLiteral += `const id=c[ELYSIA_REQUEST_ID]
`;
  let report = createReport({ trace: hooks.trace, addFn: (word) => {
    fnLiteral += word;
  } });
  if (fnLiteral += "try{", hasCookie) {
    let get = (name, defaultValue) => {
      let value = cookieMeta?.[name] ?? defaultValue;
      if (value === void 0)
        return "";
      if (!value)
        return typeof defaultValue === "string" ? `${name}:"${defaultValue}",` : `${name}:${defaultValue},`;
      if (typeof value === "string")
        return `${name}:${overrideUnsafeQuote(value)},`;
      if (value instanceof Date)
        return `${name}: new Date(${value.getTime()}),`;
      return `${name}:${value},`;
    }, options = cookieMeta ? `{secrets:${cookieMeta.secrets !== void 0 ? typeof cookieMeta.secrets === "string" ? overrideUnsafeQuote(cookieMeta.secrets) : "[" + cookieMeta.secrets.map(overrideUnsafeQuoteArrayValue).reduce((a, b) => a + `'${b}',`, "") + "]" : "undefined"},sign:${cookieMeta.sign === !0 ? !0 : cookieMeta.sign !== void 0 ? typeof cookieMeta.sign === "string" ? overrideUnsafeQuote(cookieMeta.sign) : "[" + cookieMeta.sign.map(overrideUnsafeQuoteArrayValue).reduce((a, b) => a + `'${b}',`, "") + "]" : "undefined"},` + get("domain") + get("expires") + get("httpOnly") + get("maxAge") + get("path", "/") + get("priority") + get("sameSite") + get("secure") + "}" : "undefined";
    if (hasHeaders)
      fnLiteral += `
c.cookie=await parseCookie(c.set,c.headers.cookie,${options})
`;
    else
      fnLiteral += `
c.cookie=await parseCookie(c.set,c.request.headers.get('cookie'),${options})
`;
  }
  if (hasQuery) {
    let arrayProperties = {}, objectProperties = {}, hasArrayProperty = !1, hasObjectProperty = !1;
    if (validator.query?.schema) {
      let schema = unwrapImportSchema(validator.query?.schema);
      if (Kind in schema && schema.properties)
        for (let [key, value] of Object.entries(schema.properties)) {
          if (hasElysiaMeta("ArrayQuery", value))
            arrayProperties[key] = !0, hasArrayProperty = !0;
          if (hasElysiaMeta("ObjectString", value))
            objectProperties[key] = !0, hasObjectProperty = !0;
        }
    }
    fnLiteral += `if(c.qi===-1){c.query=Object.create(null)}else{c.query=parseQueryFromURL(c.url,c.qi+1${hasArrayProperty ? "," + JSON.stringify(arrayProperties) : hasObjectProperty ? ",undefined" : ""}${hasObjectProperty ? "," + JSON.stringify(objectProperties) : ""})}`;
  }
  let isAsyncHandler = typeof handler === "function" && isAsync(handler), saveResponse = hasTrace || hooks.afterResponse?.length ? "c.response=c.responseValue= " : "", responseKeys = Object.keys(validator.response ?? {}), hasMultipleResponses = responseKeys.length > 1, hasSingle200 = responseKeys.length === 0 || responseKeys.length === 1 && responseKeys[0] === "200", maybeAsync = hasCookie || hasBody || isAsyncHandler || !!hooks.parse?.length || !!hooks.afterHandle?.some(isAsync) || !!hooks.beforeHandle?.some(isAsync) || !!hooks.transform?.some(isAsync) || !!hooks.mapResponse?.some(isAsync) || validator.body?.provider === "standard" || validator.headers?.provider === "standard" || validator.query?.provider === "standard" || validator.params?.provider === "standard" || validator.cookie?.provider === "standard" || Object.values(validator.response ?? {}).find((x) => x.provider === "standard"), maybeStream = (typeof handler === "function" ? isGenerator(handler) : !1) || !!hooks.beforeHandle?.some(isGenerator) || !!hooks.afterHandle?.some(isGenerator) || !!hooks.transform?.some(isGenerator), hasSet = inference.cookie || inference.set || hasHeaders || hasTrace || hasMultipleResponses || !hasSingle200 || isHandleFn && hasDefaultHeaders || maybeStream, _afterResponse, afterResponse = (hasStream = !0) => {
    if (_afterResponse !== void 0)
      return _afterResponse;
    if (!hooks.afterResponse?.length && !hasTrace)
      return "";
    let afterResponse2 = "";
    afterResponse2 += `
setImmediate(async()=>{if(c.responseValue){if(c.responseValue instanceof ElysiaCustomStatusResponse) c.set.status=c.responseValue.code
` + (hasStream ? `if(typeof afterHandlerStreamListener!=='undefined')for await(const v of afterHandlerStreamListener){}
` : "") + `}
`;
    let reporter = createReport({ trace: hooks.trace, addFn: (word) => {
      afterResponse2 += word;
    } })("afterResponse", { total: hooks.afterResponse?.length });
    if (hooks.afterResponse?.length && hooks.afterResponse)
      for (let i = 0;i < hooks.afterResponse.length; i++) {
        let endUnit = reporter.resolveChild(hooks.afterResponse[i].fn.name), prefix = isAsync(hooks.afterResponse[i]) ? "await " : "";
        afterResponse2 += `
${prefix}e.afterResponse[${i}](c)
`, endUnit();
      }
    return reporter.resolve(), afterResponse2 += `})
`, _afterResponse = afterResponse2;
  }, mapResponse3 = (r = "r") => {
    let after = afterResponse(), response = `${hasSet ? "mapResponse" : "mapCompactResponse"}(${saveResponse}${r}${hasSet ? ",c.set" : ""}${mapResponseContext})
`;
    if (!after)
      return `return ${response}`;
    return `const _res=${response}` + after + "return _res";
  }, mapResponseContext = maybeStream && adapter.mapResponseContext ? `,${adapter.mapResponseContext}` : "";
  if (hasTrace || inference.route)
    fnLiteral += `c.route=\`${path}\`
`;
  if (hasTrace || hooks.afterResponse?.length)
    fnLiteral += `let afterHandlerStreamListener
`;
  let parseReporter = report("parse", { total: hooks.parse?.length });
  if (hasBody) {
    let hasBodyInference = !!hooks.parse?.length || inference.body || validator.body;
    if (adapter.parser.declare)
      fnLiteral += adapter.parser.declare;
    fnLiteral += `
try{`;
    let parser = typeof hooks.parse === "string" ? hooks.parse : Array.isArray(hooks.parse) && hooks.parse.length === 1 ? typeof hooks.parse[0] === "string" ? hooks.parse[0] : typeof hooks.parse[0].fn === "string" ? hooks.parse[0].fn : void 0 : void 0;
    if (!parser && validator.body && !hooks.parse?.length) {
      let schema = validator.body.schema;
      if (schema && schema.anyOf && schema[Kind] === "Union" && schema.anyOf?.length === 2 && schema.anyOf?.find((x) => x[Kind] === "ElysiaForm"))
        parser = "formdata";
    }
    if (parser && defaultParsers.includes(parser)) {
      let reporter = report("parse", { total: hooks.parse?.length }), isOptionalBody = !!validator.body?.isOptional;
      switch (parser) {
        case "json":
        case "application/json":
          fnLiteral += adapter.parser.json(isOptionalBody);
          break;
        case "text":
        case "text/plain":
          fnLiteral += adapter.parser.text(isOptionalBody);
          break;
        case "urlencoded":
        case "application/x-www-form-urlencoded":
          fnLiteral += adapter.parser.urlencoded(isOptionalBody);
          break;
        case "arrayBuffer":
        case "application/octet-stream":
          fnLiteral += adapter.parser.arrayBuffer(isOptionalBody);
          break;
        case "formdata":
        case "multipart/form-data":
          fnLiteral += adapter.parser.formData(isOptionalBody);
          break;
        default:
          if (parser[0] in app["~parser"])
            fnLiteral += hasHeaders ? "let contentType = c.headers['content-type']" : "let contentType = c.request.headers.get('content-type')", fnLiteral += `
if(contentType){const index=contentType.indexOf(';')
if(index!==-1)contentType=contentType.substring(0,index)}
else{contentType=''}c.contentType=contentType
let result=parser['${parser}'](c, contentType)
if(result instanceof Promise)result=await result
if(result instanceof ElysiaCustomStatusResponse)throw result
if(result!==undefined)c.body=result
delete c.contentType
`;
          break;
      }
      reporter.resolve();
    } else if (hasBodyInference) {
      fnLiteral += `
`, fnLiteral += `let contentType
if(c.request.body)`, fnLiteral += hasHeaders ? `contentType=c.headers['content-type']
` : `contentType=c.request.headers.get('content-type')
`;
      let hasDefaultParser = !1;
      if (hooks.parse?.length)
        fnLiteral += `if(contentType){
const index=contentType.indexOf(';')

if(index!==-1)contentType=contentType.substring(0,index)}else{contentType=''}let used=false
c.contentType=contentType
`;
      else {
        hasDefaultParser = !0;
        let isOptionalBody = !!validator.body?.isOptional;
        fnLiteral += `if(contentType)switch(contentType.charCodeAt(12)){
case 106:` + adapter.parser.json(isOptionalBody) + `break
case 120:` + adapter.parser.urlencoded(isOptionalBody) + `break
case 111:` + adapter.parser.arrayBuffer(isOptionalBody) + `break
case 114:` + adapter.parser.formData(isOptionalBody) + `break
default:if(contentType.charCodeAt(0)===116){` + adapter.parser.text(isOptionalBody) + `}break
}`;
      }
      let reporter = report("parse", { total: hooks.parse?.length });
      if (hooks.parse)
        for (let i = 0;i < hooks.parse.length; i++) {
          let name = `bo${i}`;
          if (i !== 0)
            fnLiteral += `
if(!used){`;
          if (typeof hooks.parse[i].fn === "string") {
            let endUnit = reporter.resolveChild(hooks.parse[i].fn), isOptionalBody = !!validator.body?.isOptional;
            switch (hooks.parse[i].fn) {
              case "json":
              case "application/json":
                hasDefaultParser = !0, fnLiteral += adapter.parser.json(isOptionalBody);
                break;
              case "text":
              case "text/plain":
                hasDefaultParser = !0, fnLiteral += adapter.parser.text(isOptionalBody);
                break;
              case "urlencoded":
              case "application/x-www-form-urlencoded":
                hasDefaultParser = !0, fnLiteral += adapter.parser.urlencoded(isOptionalBody);
                break;
              case "arrayBuffer":
              case "application/octet-stream":
                hasDefaultParser = !0, fnLiteral += adapter.parser.arrayBuffer(isOptionalBody);
                break;
              case "formdata":
              case "multipart/form-data":
                hasDefaultParser = !0, fnLiteral += adapter.parser.formData(isOptionalBody);
                break;
              default:
                fnLiteral += `let ${name}=parser['${hooks.parse[i].fn}'](c,contentType)
if(${name} instanceof Promise)${name}=await ${name}
if(${name}!==undefined){c.body=${name};used=true;}
`;
            }
            endUnit();
          } else {
            let endUnit = reporter.resolveChild(hooks.parse[i].fn.name);
            fnLiteral += `let ${name}=e.parse[${i}]
${name}=${name}(c,contentType)
if(${name} instanceof Promise)${name}=await ${name}
if(${name}!==undefined){c.body=${name};used=true}`, endUnit();
          }
          if (i !== 0)
            fnLiteral += "}";
          if (hasDefaultParser)
            break;
        }
      if (reporter.resolve(), !hasDefaultParser) {
        let isOptionalBody = !!validator.body?.isOptional;
        if (hooks.parse?.length)
          fnLiteral += `
if(!used){
`;
        fnLiteral += `switch(contentType){case 'application/json':
` + adapter.parser.json(isOptionalBody) + `break
case 'text/plain':` + adapter.parser.text(isOptionalBody) + `break
case 'application/x-www-form-urlencoded':` + adapter.parser.urlencoded(isOptionalBody) + `break
case 'application/octet-stream':` + adapter.parser.arrayBuffer(isOptionalBody) + `break
case 'multipart/form-data':` + adapter.parser.formData(isOptionalBody) + `break
`;
        for (let key of Object.keys(app["~parser"]))
          fnLiteral += `case '${key}':let bo${key}=parser['${key}'](c,contentType)
if(bo${key} instanceof Promise)bo${key}=await bo${key}
if(bo${key} instanceof ElysiaCustomStatusResponse){` + mapResponse3(`bo${key}`) + `}if(bo${key}!==undefined)c.body=bo${key}
break
`;
        if (hooks.parse?.length)
          fnLiteral += "}";
        fnLiteral += "}";
      }
      if (hooks.parse?.length)
        fnLiteral += `
delete c.contentType`;
    }
    fnLiteral += "}catch(error){throw new ParseError(error)}";
  }
  if (parseReporter.resolve(), hooks?.transform || hasTrace) {
    let reporter = report("transform", { total: hooks.transform?.length });
    if (hooks.transform?.length) {
      fnLiteral += `let transformed
`;
      for (let i = 0;i < hooks.transform.length; i++) {
        let transform = hooks.transform[i], endUnit = reporter.resolveChild(transform.fn.name);
        if (fnLiteral += isAsync(transform) ? `transformed=await e.transform[${i}](c)
` : `transformed=e.transform[${i}](c)
`, transform.subType === "mapDerive")
          fnLiteral += "if(transformed instanceof ElysiaCustomStatusResponse){" + mapResponse3("transformed") + `}else{transformed.request=c.request
transformed.store=c.store
transformed.qi=c.qi
transformed.path=c.path
transformed.url=c.url
transformed.redirect=c.redirect
transformed.set=c.set
transformed.error=c.error
c=transformed}`;
        else
          fnLiteral += "if(transformed instanceof ElysiaCustomStatusResponse){" + mapResponse3("transformed") + `}else Object.assign(c,transformed)
`;
        endUnit();
      }
    }
    reporter.resolve();
  }
  let fileUnions = [];
  if (validator) {
    if (validator.headers) {
      if (validator.headers.hasDefault)
        for (let [key, value] of Object.entries(Default3(validator.headers.schema, {}))) {
          let parsed = typeof value === "object" ? JSON.stringify(value) : typeof value === "string" ? `'${value}'` : value;
          if (parsed !== void 0)
            fnLiteral += `c.headers['${key}']??=${parsed}
`;
        }
      if (fnLiteral += composeCleaner({ name: "c.headers", schema: validator.headers, type: "headers", normalize }), validator.headers.isOptional)
        fnLiteral += "if(isNotEmpty(c.headers)){";
      if (validator.headers?.provider === "standard")
        fnLiteral += `let vah=validator.headers.Check(c.headers)
if(vah instanceof Promise)vah=await vah
if(vah.issues){` + validation.validate("headers", void 0, "vah.issues") + `}else{c.headers=vah.value}
`;
      else if (validator.headers?.schema?.noValidate !== !0)
        fnLiteral += "if(validator.headers.Check(c.headers) === false){" + validation.validate("headers") + "}";
      if (validator.headers.hasTransform)
        fnLiteral += coerceTransformDecodeError(`c.headers=validator.headers.Decode(c.headers)
`, "headers", allowUnsafeValidationDetails);
      if (validator.headers.isOptional)
        fnLiteral += "}";
    }
    if (validator.params) {
      if (validator.params.hasDefault)
        for (let [key, value] of Object.entries(Default3(validator.params.schema, {}))) {
          let parsed = typeof value === "object" ? JSON.stringify(value) : typeof value === "string" ? `'${value}'` : value;
          if (parsed !== void 0)
            fnLiteral += `c.params['${key}']??=${parsed}
`;
        }
      if (validator.params.provider === "standard")
        fnLiteral += `let vap=validator.params.Check(c.params)
if(vap instanceof Promise)vap=await vap
if(vap.issues){` + validation.validate("params", void 0, "vap.issues") + `}else{c.params=vap.value}
`;
      else if (validator.params?.schema?.noValidate !== !0)
        fnLiteral += "if(validator.params.Check(c.params)===false){" + validation.validate("params") + "}";
      if (validator.params.hasTransform)
        fnLiteral += coerceTransformDecodeError(`c.params=validator.params.Decode(c.params)
`, "params", allowUnsafeValidationDetails);
    }
    if (validator.query) {
      if (Kind in validator.query?.schema && validator.query.hasDefault)
        for (let [key, value] of Object.entries(Default3(validator.query.schema, {}))) {
          let parsed = typeof value === "object" ? JSON.stringify(value) : typeof value === "string" ? `'${value}'` : value;
          if (parsed !== void 0)
            fnLiteral += `if(c.query['${key}']===undefined)c.query['${key}']=${parsed}
`;
        }
      if (fnLiteral += composeCleaner({ name: "c.query", schema: validator.query, type: "query", normalize }), validator.query.isOptional)
        fnLiteral += "if(isNotEmpty(c.query)){";
      if (validator.query.provider === "standard")
        fnLiteral += `let vaq=validator.query.Check(c.query)
if(vaq instanceof Promise)vaq=await vaq
if(vaq.issues){` + validation.validate("query", void 0, "vaq.issues") + `}else{c.query=vaq.value}
`;
      else if (validator.query?.schema?.noValidate !== !0)
        fnLiteral += "if(validator.query.Check(c.query)===false){" + validation.validate("query") + "}";
      if (validator.query.hasTransform)
        fnLiteral += coerceTransformDecodeError(`c.query=validator.query.Decode(c.query)
`, "query", allowUnsafeValidationDetails), fnLiteral += coerceTransformDecodeError(`c.query=validator.query.Decode(c.query)
`, "query", allowUnsafeValidationDetails);
      if (validator.query.isOptional)
        fnLiteral += "}";
    }
    if (hasBody && validator.body) {
      if (validator.body.hasTransform || validator.body.isOptional)
        fnLiteral += `const isNotEmptyObject=c.body&&(typeof c.body==="object"&&(isNotEmpty(c.body)||c.body instanceof ArrayBuffer))
`;
      let hasUnion = isUnion(validator.body.schema), hasNonUnionFileWithDefault = !1;
      if (validator.body.hasDefault) {
        let value = Default3(validator.body.schema, validator.body.schema.type === "object" || unwrapImportSchema(validator.body.schema)[Kind] === "Object" ? {} : void 0), schema = unwrapImportSchema(validator.body.schema);
        if (!hasUnion && value && typeof value === "object" && (hasType("File", schema) || hasType("Files", schema))) {
          hasNonUnionFileWithDefault = !0;
          for (let [k2, v] of Object.entries(value))
            if (v === "File" || v === "Files")
              delete value[k2];
          if (!isNotEmpty(value))
            value = void 0;
        }
        let parsed = typeof value === "object" ? JSON.stringify(value) : typeof value === "string" ? `'${value}'` : value;
        if (value !== void 0 && value !== null)
          if (Array.isArray(value))
            fnLiteral += `if(!c.body)c.body=${parsed}
`;
          else if (typeof value === "object")
            fnLiteral += `c.body=Object.assign(${parsed},c.body)
`;
          else
            fnLiteral += `c.body=${parsed}
`;
        if (fnLiteral += composeCleaner({ name: "c.body", schema: validator.body, type: "body", normalize }), validator.body.provider === "standard")
          fnLiteral += `let vab=validator.body.Check(c.body)
if(vab instanceof Promise)vab=await vab
if(vab.issues){` + validation.validate("body", void 0, "vab.issues") + `}else{c.body=vab.value}
`;
        else if (validator.body?.schema?.noValidate !== !0)
          if (validator.body.isOptional)
            fnLiteral += "if(isNotEmptyObject&&validator.body.Check(c.body)===false){" + validation.validate("body") + "}";
          else
            fnLiteral += "if(validator.body.Check(c.body)===false){" + validation.validate("body") + "}";
      } else if (fnLiteral += composeCleaner({ name: "c.body", schema: validator.body, type: "body", normalize }), validator.body.provider === "standard")
        fnLiteral += `let vab=validator.body.Check(c.body)
if(vab instanceof Promise)vab=await vab
if(vab.issues){` + validation.validate("body", void 0, "vab.issues") + `}else{c.body=vab.value}
`;
      else if (validator.body?.schema?.noValidate !== !0)
        if (validator.body.isOptional)
          fnLiteral += "if(isNotEmptyObject&&validator.body.Check(c.body)===false){" + validation.validate("body") + "}";
        else
          fnLiteral += "if(validator.body.Check(c.body)===false){" + validation.validate("body") + "}";
      if (validator.body.hasTransform)
        fnLiteral += coerceTransformDecodeError(`if(isNotEmptyObject)c.body=validator.body.Decode(c.body)
`, "body", allowUnsafeValidationDetails);
      if (hasUnion && validator.body.schema.anyOf?.length) {
        let iterator = Object.values(validator.body.schema.anyOf);
        for (let i = 0;i < iterator.length; i++) {
          let type = iterator[i];
          if (hasType("File", type) || hasType("Files", type)) {
            let candidate = getSchemaValidator(type, { modules: app.definitions.typebox, dynamic: !app.config.aot, models: app.definitions.type, normalize: app.config.normalize, additionalCoerce: coercePrimitiveRoot(), sanitize: () => app.config.sanitize });
            if (candidate) {
              let isFirst = fileUnions.length === 0, iterator2 = Object.entries(type.properties), validator2 = isFirst ? `
` : " else ";
              validator2 += `if(fileUnions[${fileUnions.length}].Check(c.body)){`;
              let validateFile2 = "", validatorLength = 0;
              for (let i2 = 0;i2 < iterator2.length; i2++) {
                let [k2, v] = iterator2[i2];
                if (!v.extension || v[Kind] !== "File" && v[Kind] !== "Files")
                  continue;
                if (validatorLength)
                  validateFile2 += ",";
                validateFile2 += `fileType(c.body.${k2},${JSON.stringify(v.extension)},'body.${k2}')`, validatorLength++;
              }
              if (validateFile2) {
                if (validatorLength === 1)
                  validator2 += `await ${validateFile2}
`;
                else if (validatorLength > 1)
                  validator2 += `await Promise.all([${validateFile2}])
`;
                validator2 += "}", fnLiteral += validator2, fileUnions.push(candidate);
              }
            }
          }
        }
      } else if (hasNonUnionFileWithDefault || !hasUnion && (hasType("File", unwrapImportSchema(validator.body.schema)) || hasType("Files", unwrapImportSchema(validator.body.schema)))) {
        let validateFile2 = "", i = 0;
        for (let [k2, v] of Object.entries(unwrapImportSchema(validator.body.schema).properties)) {
          if (!v.extension || v[Kind] !== "File" && v[Kind] !== "Files")
            continue;
          if (i)
            validateFile2 += ",";
          validateFile2 += `fileType(c.body.${k2},${JSON.stringify(v.extension)},'body.${k2}')`, i++;
        }
        if (i)
          fnLiteral += `
`;
        if (i === 1)
          fnLiteral += `await ${validateFile2}
`;
        else if (i > 1)
          fnLiteral += `await Promise.all([${validateFile2}])
`;
      }
    }
    if (validator.cookie) {
      if (validator.cookie.config = mergeCookie(validator.cookie.config, validator.cookie?.config ?? {}), fnLiteral += `let cookieValue={}
for(const [key,value] of Object.entries(c.cookie))cookieValue[key]=value.value
`, validator.cookie.isOptional)
        fnLiteral += "if(isNotEmpty(c.cookie)){";
      if (validator.cookie.provider === "standard")
        fnLiteral += `let vac=validator.cookie.Check(cookieValue)
if(vac instanceof Promise)vac=await vac
if(vac.issues){` + validation.validate("cookie", void 0, "vac.issues") + `}else{cookieValue=vac.value}
`, fnLiteral += `for(const k of Object.keys(cookieValue))c.cookie[k].value=cookieValue[k]
`;
      else if (validator.body?.schema?.noValidate !== !0) {
        if (fnLiteral += "if(validator.cookie.Check(cookieValue)===false){" + validation.validate("cookie", "cookieValue") + "}", validator.cookie.hasTransform)
          fnLiteral += coerceTransformDecodeError("for(const [key,value] of Object.entries(validator.cookie.Decode(cookieValue))){c.cookie[key].cookie.value = value}", "cookie", allowUnsafeValidationDetails);
      }
      if (validator.cookie.isOptional)
        fnLiteral += "}";
    }
  }
  if (hooks?.beforeHandle || hasTrace) {
    let reporter = report("beforeHandle", { total: hooks.beforeHandle?.length }), hasResolve = !1;
    if (hooks.beforeHandle?.length)
      for (let i = 0;i < hooks.beforeHandle.length; i++) {
        let beforeHandle = hooks.beforeHandle[i], endUnit = reporter.resolveChild(beforeHandle.fn.name), returning = hasReturn(beforeHandle);
        if (beforeHandle.subType === "resolve" || beforeHandle.subType === "mapResolve") {
          if (!hasResolve)
            hasResolve = !0, fnLiteral += `
let resolved
`;
          if (fnLiteral += isAsync(beforeHandle) ? `resolved=await e.beforeHandle[${i}](c);
` : `resolved=e.beforeHandle[${i}](c);
`, beforeHandle.subType === "mapResolve")
            fnLiteral += "if(resolved instanceof ElysiaCustomStatusResponse){" + mapResponse3("resolved") + `}else{resolved.request=c.request
resolved.store=c.store
resolved.qi=c.qi
resolved.path=c.path
resolved.url=c.url
resolved.redirect=c.redirect
resolved.set=c.set
resolved.error=c.error
c=resolved}`;
          else
            fnLiteral += "if(resolved instanceof ElysiaCustomStatusResponse){" + mapResponse3("resolved") + `}else Object.assign(c, resolved)
`;
          endUnit();
        } else if (!returning)
          fnLiteral += isAsync(beforeHandle) ? `await e.beforeHandle[${i}](c)
` : `e.beforeHandle[${i}](c)
`, endUnit();
        else {
          if (fnLiteral += isAsync(beforeHandle) ? `be=await e.beforeHandle[${i}](c)
` : `be=e.beforeHandle[${i}](c)
`, endUnit("be"), fnLiteral += "if(be!==undefined){", reporter.resolve(), hooks.afterHandle?.length || hasTrace) {
            report("handle", { name: isHandleFn ? handler.name : void 0 }).resolve();
            let reporter2 = report("afterHandle", { total: hooks.afterHandle?.length });
            if (hooks.afterHandle?.length)
              for (let i2 = 0;i2 < hooks.afterHandle.length; i2++) {
                let hook = hooks.afterHandle[i2], returning2 = hasReturn(hook), endUnit2 = reporter2.resolveChild(hook.fn.name);
                if (fnLiteral += `c.response=c.responseValue=be
`, !returning2)
                  fnLiteral += isAsync(hook.fn) ? `await e.afterHandle[${i2}](c, be)
` : `e.afterHandle[${i2}](c, be)
`;
                else
                  fnLiteral += isAsync(hook.fn) ? `af=await e.afterHandle[${i2}](c)
` : `af=e.afterHandle[${i2}](c)
`, fnLiteral += `if(af!==undefined) c.response=c.responseValue=be=af
`;
                endUnit2("af");
              }
            reporter2.resolve();
          }
          if (validator.response)
            fnLiteral += validation.response("be");
          let mapResponseReporter = report("mapResponse", { total: hooks.mapResponse?.length });
          if (hooks.mapResponse?.length) {
            fnLiteral += `c.response=c.responseValue=be
`;
            for (let i2 = 0;i2 < hooks.mapResponse.length; i2++) {
              let mapResponse4 = hooks.mapResponse[i2], endUnit2 = mapResponseReporter.resolveChild(mapResponse4.fn.name);
              fnLiteral += `if(mr===undefined){mr=${isAsyncName(mapResponse4) ? "await " : ""}e.mapResponse[${i2}](c)
if(mr!==undefined)be=c.response=c.responseValue=mr}`, endUnit2();
            }
          }
          mapResponseReporter.resolve(), fnLiteral += afterResponse(), fnLiteral += encodeCookie(), fnLiteral += `return mapEarlyResponse(${saveResponse}be,c.set${mapResponseContext})}
`;
        }
      }
    reporter.resolve();
  }
  function reportHandler(name) {
    let handleReporter = report("handle", { name, alias: "reportHandler" });
    return () => {
      if (hasTrace)
        fnLiteral += 'if(r&&(r[Symbol.iterator]||r[Symbol.asyncIterator])&&typeof r.next==="function"){' + (maybeAsync ? "" : "(async()=>{") + `const stream=await tee(r,3)
r=stream[0]
const listener=stream[1]
` + (hasTrace || hooks.afterResponse?.length ? `afterHandlerStreamListener=stream[2]
` : "") + `setImmediate(async ()=>{if(listener)for await(const v of listener){}
`, handleReporter.resolve(), fnLiteral += "})" + (maybeAsync ? "" : "})()") + "}else{", handleReporter.resolve(), fnLiteral += `}
`;
    };
  }
  if (hooks.afterHandle?.length || hasTrace) {
    let resolveHandler = reportHandler(isHandleFn ? handler.name : void 0);
    if (hooks.afterHandle?.length)
      fnLiteral += isAsyncHandler ? `let r=c.response=c.responseValue=await ${handle}
` : `let r=c.response=c.responseValue=${handle}
`;
    else
      fnLiteral += isAsyncHandler ? `let r=await ${handle}
` : `let r=${handle}
`;
    resolveHandler();
    let reporter = report("afterHandle", { total: hooks.afterHandle?.length });
    if (hooks.afterHandle?.length)
      for (let i = 0;i < hooks.afterHandle.length; i++) {
        let hook = hooks.afterHandle[i], returning = hasReturn(hook), endUnit = reporter.resolveChild(hook.fn.name);
        if (!returning)
          fnLiteral += isAsync(hook.fn) ? `await e.afterHandle[${i}](c)
` : `e.afterHandle[${i}](c)
`, endUnit();
        else if (fnLiteral += isAsync(hook.fn) ? `af=await e.afterHandle[${i}](c)
` : `af=e.afterHandle[${i}](c)
`, endUnit("af"), validator.response)
          fnLiteral += "if(af!==undefined){", reporter.resolve(), fnLiteral += validation.response("af"), fnLiteral += "c.response=c.responseValue=af}";
        else
          fnLiteral += "if(af!==undefined){", reporter.resolve(), fnLiteral += "c.response=c.responseValue=af}";
      }
    if (reporter.resolve(), hooks.afterHandle?.length)
      fnLiteral += `r=c.response
`;
    if (validator.response)
      fnLiteral += validation.response();
    fnLiteral += encodeCookie();
    let mapResponseReporter = report("mapResponse", { total: hooks.mapResponse?.length });
    if (hooks.mapResponse?.length)
      for (let i = 0;i < hooks.mapResponse.length; i++) {
        let mapResponse4 = hooks.mapResponse[i], endUnit = mapResponseReporter.resolveChild(mapResponse4.fn.name);
        fnLiteral += `mr=${isAsyncName(mapResponse4) ? "await " : ""}e.mapResponse[${i}](c)
if(mr!==undefined)r=c.response=c.responseValue=mr
`, endUnit();
      }
    mapResponseReporter.resolve(), fnLiteral += mapResponse3();
  } else {
    let resolveHandler = reportHandler(isHandleFn ? handler.name : void 0);
    if (validator.response || hooks.mapResponse?.length || hasTrace) {
      if (fnLiteral += isAsyncHandler ? `let r=await ${handle}
` : `let r=${handle}
`, resolveHandler(), validator.response)
        fnLiteral += validation.response();
      let mapResponseReporter = report("mapResponse", { total: hooks.mapResponse?.length });
      if (hooks.mapResponse?.length) {
        fnLiteral += `
c.response=c.responseValue=r
`;
        for (let i = 0;i < hooks.mapResponse.length; i++) {
          let mapResponse4 = hooks.mapResponse[i], endUnit = mapResponseReporter.resolveChild(mapResponse4.fn.name);
          fnLiteral += `
if(mr===undefined){mr=${isAsyncName(mapResponse4) ? "await " : ""}e.mapResponse[${i}](c)
if(mr!==undefined)r=c.response=c.responseValue=mr}
`, endUnit();
        }
      }
      if (mapResponseReporter.resolve(), fnLiteral += encodeCookie(), handler instanceof Response)
        fnLiteral += afterResponse(), fnLiteral += inference.set ? `if(isNotEmpty(c.set.headers)||c.set.status!==200||c.set.redirect||c.set.cookie)return mapResponse(${saveResponse}${handle}.clone(),c.set${mapResponseContext})
else return ${handle}.clone()` : `return ${handle}.clone()`, fnLiteral += `
`;
      else
        fnLiteral += mapResponse3();
    } else if (hasCookie || hasTrace) {
      fnLiteral += isAsyncHandler ? `let r=await ${handle}
` : `let r=${handle}
`, resolveHandler();
      let mapResponseReporter = report("mapResponse", { total: hooks.mapResponse?.length });
      if (hooks.mapResponse?.length) {
        fnLiteral += `c.response=c.responseValue= r
`;
        for (let i = 0;i < hooks.mapResponse.length; i++) {
          let mapResponse4 = hooks.mapResponse[i], endUnit = mapResponseReporter.resolveChild(mapResponse4.fn.name);
          fnLiteral += `if(mr===undefined){mr=${isAsyncName(mapResponse4) ? "await " : ""}e.mapResponse[${i}](c)
if(mr!==undefined)r=c.response=c.responseValue=mr}`, endUnit();
        }
      }
      mapResponseReporter.resolve(), fnLiteral += encodeCookie() + mapResponse3();
    } else {
      resolveHandler();
      let handled = isAsyncHandler ? `await ${handle}` : handle;
      if (handler instanceof Response)
        fnLiteral += afterResponse(), fnLiteral += inference.set ? `if(isNotEmpty(c.set.headers)||c.set.status!==200||c.set.redirect||c.set.cookie)return mapResponse(${saveResponse}${handle}.clone(),c.set${mapResponseContext})
else return ${handle}.clone()
` : `return ${handle}.clone()
`;
      else
        fnLiteral += mapResponse3(handled);
    }
  }
  if (fnLiteral += `
}catch(error){`, !maybeAsync && hooks.error?.length)
    fnLiteral += "return(async()=>{";
  if (fnLiteral += `const set=c.set
if(!set.status||set.status<300)set.status=error?.status||500
`, hasCookie)
    fnLiteral += encodeCookie();
  if (hasTrace && hooks.trace)
    for (let i = 0;i < hooks.trace.length; i++)
      fnLiteral += `report${i}?.resolve(error);reportChild${i}?.(error)
`;
  let errorReporter = report("error", { total: hooks.error?.length });
  if (hooks.error?.length) {
    if (fnLiteral += `c.error=error
`, hasValidation)
      fnLiteral += `if(error instanceof TypeBoxError){c.code="VALIDATION"
c.set.status=422}else{c.code=error.code??error[ERROR_CODE]??"UNKNOWN"}`;
    else
      fnLiteral += `c.code=error.code??error[ERROR_CODE]??"UNKNOWN"
`;
    if (fnLiteral += `let er
`, hooks.mapResponse?.length)
      fnLiteral += `let mep
`;
    for (let i = 0;i < hooks.error.length; i++) {
      let endUnit = errorReporter.resolveChild(hooks.error[i].fn.name);
      if (isAsync(hooks.error[i]))
        fnLiteral += `er=await e.error[${i}](c)
`;
      else
        fnLiteral += `er=e.error[${i}](c)
if(er instanceof Promise)er=await er
`;
      if (endUnit(), hooks.mapResponse?.length) {
        let mapResponseReporter = report("mapResponse", { total: hooks.mapResponse?.length });
        for (let i2 = 0;i2 < hooks.mapResponse.length; i2++) {
          let mapResponse4 = hooks.mapResponse[i2], endUnit2 = mapResponseReporter.resolveChild(mapResponse4.fn.name);
          fnLiteral += `c.response=c.responseValue=er
mep=e.mapResponse[${i2}](c)
if(mep instanceof Promise)er=await er
if(mep!==undefined)er=mep
`, endUnit2();
        }
        mapResponseReporter.resolve();
      }
      if (fnLiteral += `er=mapEarlyResponse(er,set${mapResponseContext})
`, fnLiteral += "if(er){", hasTrace && hooks.trace) {
        for (let i2 = 0;i2 < hooks.trace.length; i2++)
          fnLiteral += `report${i2}.resolve()
`;
        errorReporter.resolve();
      }
      fnLiteral += afterResponse(!1), fnLiteral += "return er}";
    }
  }
  if (errorReporter.resolve(), fnLiteral += "return handleError(c,error,true)", !maybeAsync && hooks.error?.length)
    fnLiteral += "})()";
  fnLiteral += "}";
  let adapterVariables = adapter.inject ? Object.keys(adapter.inject).join(",") + "," : "", init = "const {handler,handleError,hooks:e, " + allocateIf("validator,", hasValidation) + "mapResponse,mapCompactResponse,mapEarlyResponse,isNotEmpty,utils:{" + allocateIf("parseQuery,", hasBody) + allocateIf("parseQueryFromURL,", hasQuery) + "},error:{" + allocateIf("ValidationError,", hasValidation) + allocateIf("ParseError", hasBody) + "},fileType,schema,definitions,tee,ERROR_CODE," + allocateIf("parseCookie,", hasCookie) + allocateIf("signCookie,", hasCookie) + allocateIf("decodeURIComponent,", hasQuery) + "ElysiaCustomStatusResponse," + allocateIf("ELYSIA_TRACE,", hasTrace) + allocateIf("ELYSIA_REQUEST_ID,", hasTrace) + allocateIf("parser,", hooks.parse?.length) + allocateIf("getServer,", inference.server) + allocateIf("fileUnions,", fileUnions.length) + adapterVariables + allocateIf("TypeBoxError", hasValidation) + `}=hooks
const trace=e.trace
return ${maybeAsync ? "async " : ""}function handle(c){`;
  if (hooks.beforeHandle?.length)
    init += `let be
`;
  if (hooks.afterHandle?.length)
    init += `let af
`;
  if (hooks.mapResponse?.length)
    init += `let mr
`;
  if (allowMeta)
    init += `c.schema=schema
c.defs=definitions
`;
  fnLiteral = init + fnLiteral + "}", init = "";
  try {
    return Function("hooks", `"use strict";
` + fnLiteral)({ handler, hooks: lifeCycleToFn(hooks), validator: hasValidation ? validator : void 0, handleError: app.handleError, mapResponse: adapterHandler.mapResponse, mapCompactResponse: adapterHandler.mapCompactResponse, mapEarlyResponse: adapterHandler.mapEarlyResponse, isNotEmpty, utils: { parseQuery: hasBody ? parseQuery : void 0, parseQueryFromURL: hasQuery ? validator.query?.provider === "standard" ? parseQueryStandardSchema : parseQueryFromURL : void 0 }, error: { ValidationError: hasValidation ? ValidationError : void 0, ParseError: hasBody ? ParseError : void 0 }, fileType, schema: app.router.history, definitions: app.definitions.type, tee, ERROR_CODE, parseCookie: hasCookie ? parseCookie : void 0, signCookie: hasCookie ? signCookie : void 0, Cookie: hasCookie ? Cookie : void 0, decodeURIComponent: hasQuery ? import_fast_decode_uri_component3.default : void 0, ElysiaCustomStatusResponse, ELYSIA_TRACE: hasTrace ? ELYSIA_TRACE : void 0, ELYSIA_REQUEST_ID: hasTrace ? ELYSIA_REQUEST_ID : void 0, getServer: inference.server ? () => app.getServer() : void 0, fileUnions: fileUnions.length ? fileUnions : void 0, TypeBoxError: hasValidation ? TypeBoxError : void 0, parser: app["~parser"], ...adapter.inject });
  } catch (error) {
    let debugHooks = lifeCycleToFn(hooks);
    console.log("[Composer] failed to generate optimized handler"), console.log("---"), console.log({ handler: typeof handler === "function" ? handler.toString() : handler, instruction: fnLiteral, hooks: { ...debugHooks, transform: debugHooks?.transform?.map?.((x) => x.toString()), resolve: debugHooks?.resolve?.map?.((x) => x.toString()), beforeHandle: debugHooks?.beforeHandle?.map?.((x) => x.toString()), afterHandle: debugHooks?.afterHandle?.map?.((x) => x.toString()), mapResponse: debugHooks?.mapResponse?.map?.((x) => x.toString()), parse: debugHooks?.parse?.map?.((x) => x.toString()), error: debugHooks?.error?.map?.((x) => x.toString()), afterResponse: debugHooks?.afterResponse?.map?.((x) => x.toString()), stop: debugHooks?.stop?.map?.((x) => x.toString()) }, validator, definitions: app.definitions.type, error }), console.log("---"), process.exit(1);
  }
}, createOnRequestHandler = (app, addFn) => {
  let fnLiteral = "", reporter = createReport({ trace: app.event.trace, addFn: addFn ?? ((word) => {
    fnLiteral += word;
  }) })("request", { total: app.event.request?.length });
  if (app.event.request?.length) {
    fnLiteral += "try{";
    for (let i = 0;i < app.event.request.length; i++) {
      let hook = app.event.request[i], withReturn = hasReturn(hook), maybeAsync = isAsync(hook), endUnit = reporter.resolveChild(app.event.request[i].fn.name);
      if (withReturn)
        fnLiteral += `re=mapEarlyResponse(${maybeAsync ? "await " : ""}onRequest[${i}](c),c.set)
`, endUnit("re"), fnLiteral += `if(re!==undefined)return re
`;
      else
        fnLiteral += `${maybeAsync ? "await " : ""}onRequest[${i}](c)
`, endUnit();
    }
    fnLiteral += "}catch(error){return app.handleError(c,error,false)}";
  }
  return reporter.resolve(), fnLiteral;
}, createHoc = (app, fnName = "map") => {
  let hoc = app.extender.higherOrderFunctions;
  if (!hoc.length)
    return "return " + fnName;
  let adapter = app["~adapter"].composeGeneralHandler, handler = fnName;
  for (let i = 0;i < hoc.length; i++)
    handler = `hoc[${i}](${handler},${adapter.parameters})`;
  return `return function hocMap(${adapter.parameters}){return ${handler}(${adapter.parameters})}`;
}, composeGeneralHandler = (app) => {
  let adapter = app["~adapter"].composeGeneralHandler;
  app.router.http.build();
  let isWebstandard = app["~adapter"].isWebStandard, hasTrace = app.event.trace?.length, fnLiteral = "", router = app.router, findDynamicRoute = router.http.root.WS ? "const route=router.find(r.method==='GET'&&r.headers.get('upgrade')==='websocket'?'WS':r.method,p)" : "const route=router.find(r.method,p)";
  if (findDynamicRoute += router.http.root.ALL ? `??router.find('ALL',p)
` : `
`, isWebstandard)
    findDynamicRoute += 'if(r.method==="HEAD"){const route=router.find("GET",p);if(route){c.params=route.params;const _res=route.store.handler?route.store.handler(c):route.store.compile()(c);if(_res)return Promise.resolve(_res).then((_res)=>{if(!_res.headers)_res.headers=new Headers();return getResponseLength(_res).then((length)=>{_res.headers.set("content-length", length);return new Response(null,{status:_res.status,statusText:_res.statusText,headers:_res.headers});})});}}';
  let afterResponse = `c.error=notFound
`;
  if (app.event.afterResponse?.length && !app.event.error) {
    afterResponse = `
c.error=notFound
`;
    let prefix = app.event.afterResponse.some(isAsync) ? "async" : "";
    afterResponse += `
setImmediate(${prefix}()=>{if(c.responseValue instanceof ElysiaCustomStatusResponse) c.set.status=c.responseValue.code
`;
    for (let i = 0;i < app.event.afterResponse.length; i++) {
      let fn2 = app.event.afterResponse[i].fn;
      afterResponse += `
${isAsyncName(fn2) ? "await " : ""}afterResponse[${i}](c)
`;
    }
    afterResponse += `})
`;
  }
  if (app.inference.query)
    afterResponse += `
if(c.qi===-1){c.query={}}else{c.query=parseQueryFromURL(c.url,c.qi+1)}`;
  let error404 = adapter.error404(!!app.event.request?.length, !!app.event.error?.length, afterResponse);
  findDynamicRoute += error404.code, findDynamicRoute += `
c.params=route.params
if(route.store.handler)return route.store.handler(c)
return route.store.compile()(c)
`;
  let switchMap = "";
  for (let [path, methods] of Object.entries(router.static)) {
    if (switchMap += `case'${path}':`, app.config.strictPath !== !0)
      switchMap += `case'${getLoosePath(path)}':`;
    let encoded = encodePath(path);
    if (path !== encoded)
      switchMap += `case'${encoded}':`;
    if (switchMap += "switch(r.method){", "GET" in methods || "WS" in methods) {
      if (switchMap += "case 'GET':", "WS" in methods) {
        if (switchMap += `if(r.headers.get('upgrade')==='websocket')return ht[${methods.WS}].composed(c)
`, "GET" in methods === !1)
          if ("ALL" in methods)
            switchMap += `return ht[${methods.ALL}].composed(c)
`;
          else
            switchMap += `break map
`;
      }
      if ("GET" in methods)
        switchMap += `return ht[${methods.GET}].composed(c)
`;
    }
    if (isWebstandard && (("GET" in methods) || ("ALL" in methods)) && "HEAD" in methods === !1)
      switchMap += `case 'HEAD':return Promise.resolve(ht[${methods.GET ?? methods.ALL}].composed(c)).then(_ht=>getResponseLength(_ht).then((length)=>{_ht.headers.set('content-length', length)
return new Response(null,{status:_ht.status,statusText:_ht.statusText,headers:_ht.headers})
}))
`;
    for (let [method, index] of Object.entries(methods)) {
      if (method === "ALL" || method === "GET" || method === "WS")
        continue;
      switchMap += `case '${method}':return ht[${index}].composed(c)
`;
    }
    if ("ALL" in methods)
      switchMap += `default:return ht[${methods.ALL}].composed(c)
`;
    else
      switchMap += `default:break map
`;
    switchMap += "}";
  }
  let maybeAsync = !!app.event.request?.some(isAsync), adapterVariables = adapter.inject ? Object.keys(adapter.inject).join(",") + "," : "";
  if (fnLiteral += `
const {app,mapEarlyResponse,NotFoundError,randomId,handleError,status,redirect,getResponseLength,ElysiaCustomStatusResponse,` + allocateIf("parseQueryFromURL,", app.inference.query) + allocateIf("ELYSIA_TRACE,", hasTrace) + allocateIf("ELYSIA_REQUEST_ID,", hasTrace) + adapterVariables + `}=data
const store=app.singleton.store
const decorator=app.singleton.decorator
const staticRouter=app.router.static.http
const ht=app.router.history
const router=app.router.http
const trace=app.event.trace?.map(x=>typeof x==='function'?x:x.fn)??[]
const notFound=new NotFoundError()
const hoc=app.extender.higherOrderFunctions.map(x=>x.fn)
`, app.event.request?.length)
    fnLiteral += `const onRequest=app.event.request.map(x=>x.fn)
`;
  if (app.event.afterResponse?.length)
    fnLiteral += `const afterResponse=app.event.afterResponse.map(x=>x.fn)
`;
  if (fnLiteral += error404.declare, app.event.trace?.length)
    fnLiteral += "const " + app.event.trace.map((_2, i) => `tr${i}=app.event.trace[${i}].fn`).join(",") + `
`;
  if (fnLiteral += `${maybeAsync ? "async " : ""}function map(${adapter.parameters}){`, app.event.request?.length)
    fnLiteral += `let re
`;
  if (fnLiteral += adapter.createContext(app), app.event.trace?.length)
    fnLiteral += "c[ELYSIA_TRACE]=[" + app.event.trace.map((_2, i) => `tr${i}(c)`).join(",") + `]
`;
  if (fnLiteral += createOnRequestHandler(app), switchMap)
    fnLiteral += `
map: switch(p){
` + switchMap + "}";
  fnLiteral += findDynamicRoute + `}
` + createHoc(app);
  let handleError = composeErrorHandler(app);
  app.handleError = handleError;
  let fn = Function("data", `"use strict";
` + fnLiteral)({ app, mapEarlyResponse: app["~adapter"].handler.mapEarlyResponse, NotFoundError, randomId, handleError, status, redirect, getResponseLength, ElysiaCustomStatusResponse, parseQueryFromURL: app.inference.query ? parseQueryFromURL : void 0, ELYSIA_TRACE: hasTrace ? ELYSIA_TRACE : void 0, ELYSIA_REQUEST_ID: hasTrace ? ELYSIA_REQUEST_ID : void 0, ...adapter.inject });
  if (isBun)
    Bun.gc(!1);
  return fn;
}, composeErrorHandler = (app) => {
  let hooks = app.event, fnLiteral = "", adapter = app["~adapter"].composeError, adapterVariables = adapter.inject ? Object.keys(adapter.inject).join(",") + "," : "", hasTrace = !!app.event.trace?.length;
  if (fnLiteral += "const {mapResponse,ERROR_CODE,ElysiaCustomStatusResponse,ValidationError,TransformDecodeError," + allocateIf("onError,", app.event.error) + allocateIf("afterResponse,", app.event.afterResponse) + allocateIf("trace,", app.event.trace) + allocateIf("onMapResponse,", app.event.mapResponse) + allocateIf("ELYSIA_TRACE,", hasTrace) + allocateIf("ELYSIA_REQUEST_ID,", hasTrace) + adapterVariables + `}=inject
`, fnLiteral += "return async function(context,error,skipGlobal){", fnLiteral += "", hasTrace)
    fnLiteral += `const id=context[ELYSIA_REQUEST_ID]
`;
  let report = createReport({ context: "context", trace: hooks.trace, addFn: (word) => {
    fnLiteral += word;
  } }), afterResponse = () => {
    if (!hooks.afterResponse?.length && !hasTrace)
      return "";
    let afterResponse2 = "", prefix = hooks.afterResponse?.some(isAsync) ? "async" : "";
    afterResponse2 += `
setImmediate(${prefix}()=>{`;
    let reporter = createReport({ context: "context", trace: hooks.trace, addFn: (word) => {
      afterResponse2 += word;
    } })("afterResponse", { total: hooks.afterResponse?.length, name: "context" });
    if (hooks.afterResponse?.length && hooks.afterResponse)
      for (let i = 0;i < hooks.afterResponse.length; i++) {
        let fn = hooks.afterResponse[i].fn, endUnit = reporter.resolveChild(fn.name);
        afterResponse2 += `
${isAsyncName(fn) ? "await " : ""}afterResponse[${i}](context)
`, endUnit();
      }
    return reporter.resolve(), afterResponse2 += `})
`, afterResponse2;
  };
  if (fnLiteral += `const set=context.set
let _r
if(!context.code)context.code=error.code??error[ERROR_CODE]
if(!(context.error instanceof Error))context.error=error
if(error instanceof ElysiaCustomStatusResponse){set.status=error.status=error.code
error.message=error.response}`, adapter.declare)
    fnLiteral += adapter.declare;
  let saveResponse = hasTrace || !!hooks.afterResponse?.length ? "context.response = " : "";
  if (fnLiteral += `if(typeof error?.toResponse==='function'&&!(error instanceof ValidationError)&&!(error instanceof TransformDecodeError)){try{let raw=error.toResponse()
if(typeof raw?.then==='function')raw=await raw
if(raw instanceof Response)set.status=raw.status
context.response=context.responseValue=raw
}catch(toResponseError){
}
}
`, app.event.error)
    for (let i = 0;i < app.event.error.length; i++) {
      let handler = app.event.error[i], response = `${isAsync(handler) ? "await " : ""}onError[${i}](context)
`;
      if (fnLiteral += "if(skipGlobal!==true&&!context.response){", hasReturn(handler)) {
        fnLiteral += `_r=${response}
if(_r!==undefined){if(_r instanceof Response){` + afterResponse() + `return mapResponse(_r,set${adapter.mapResponseContext})}if(_r instanceof ElysiaCustomStatusResponse){error.status=error.code
error.message = error.response}if(set.status===200||!set.status)set.status=error.status
`;
        let mapResponseReporter2 = report("mapResponse", { total: hooks.mapResponse?.length, name: "context" });
        if (hooks.mapResponse?.length)
          for (let i2 = 0;i2 < hooks.mapResponse.length; i2++) {
            let mapResponse3 = hooks.mapResponse[i2], endUnit = mapResponseReporter2.resolveChild(mapResponse3.fn.name);
            fnLiteral += `context.response=context.responseValue=_r_r=${isAsyncName(mapResponse3) ? "await " : ""}onMapResponse[${i2}](context)
`, endUnit();
          }
        mapResponseReporter2.resolve(), fnLiteral += afterResponse() + `return mapResponse(${saveResponse}_r,set${adapter.mapResponseContext})}`;
      } else
        fnLiteral += response;
      fnLiteral += "}";
    }
  fnLiteral += `if(error instanceof ValidationError||error instanceof TransformDecodeError){
if(error.error)error=error.error
set.status=error.status??422
` + afterResponse() + adapter.validationError + `
}
`, fnLiteral += "if(!context.response&&error instanceof Error){" + afterResponse() + adapter.unknownError + `
}`;
  let mapResponseReporter = report("mapResponse", { total: hooks.mapResponse?.length, name: "context" });
  if (fnLiteral += `
if(!context.response)context.response=context.responseValue=error.message??error
`, hooks.mapResponse?.length) {
    fnLiteral += `let mr
`;
    for (let i = 0;i < hooks.mapResponse.length; i++) {
      let mapResponse3 = hooks.mapResponse[i], endUnit = mapResponseReporter.resolveChild(mapResponse3.fn.name);
      fnLiteral += `if(mr===undefined){mr=${isAsyncName(mapResponse3) ? "await " : ""}onMapResponse[${i}](context)
if(mr!==undefined)error=context.response=context.responseValue=mr}`, endUnit();
    }
  }
  mapResponseReporter.resolve(), fnLiteral += afterResponse() + `
return mapResponse(${saveResponse}error,set${adapter.mapResponseContext})}`;
  let mapFn = (x) => typeof x === "function" ? x : x.fn;
  return Function("inject", `"use strict";
` + fnLiteral)({ mapResponse: app["~adapter"].handler.mapResponse, ERROR_CODE, ElysiaCustomStatusResponse, ValidationError, TransformDecodeError, onError: app.event.error?.map(mapFn), afterResponse: app.event.afterResponse?.map(mapFn), trace: app.event.trace?.map(mapFn), onMapResponse: app.event.mapResponse?.map(mapFn), ELYSIA_TRACE: hasTrace ? ELYSIA_TRACE : void 0, ELYSIA_REQUEST_ID: hasTrace ? ELYSIA_REQUEST_ID : void 0, ...adapter.inject });
};
var allocateIf2 = (value, condition) => condition ? value : "", createContext = (app, route, inference, isInline = !1) => {
  let fnLiteral = "", defaultHeaders = app.setHeaders, hasTrace = !!app.event.trace?.length;
  if (hasTrace)
    fnLiteral += `const id=randomId()
`;
  let isDynamic = /[:*]/.test(route.path), getQi = `const u=request.url,s=u.indexOf('/',${app.config.handler?.standardHostname ?? !0 ? 11 : 7}),qi=u.indexOf('?', s + 1)
`, needsQuery = inference.query || !!route.hooks.query || !!route.hooks.standaloneValidator?.find((x) => x.query) || app.event.request?.length;
  if (needsQuery)
    fnLiteral += getQi;
  let getPath = !inference.path ? "" : !isDynamic ? `path:'${route.path}',` : "get path(){" + (needsQuery ? "" : getQi) + `if(qi===-1)return u.substring(s)
return u.substring(s,qi)
},`;
  if (fnLiteral += allocateIf2("const c=", !isInline) + "{request,store," + allocateIf2("qi,", needsQuery) + allocateIf2("params:request.params,", isDynamic) + getPath + allocateIf2("url:request.url,", hasTrace || inference.url || needsQuery) + "redirect,status,set:{headers:" + (isNotEmpty(defaultHeaders) ? "Object.assign({},app.setHeaders)" : "Object.create(null)") + ",status:200}", inference.server)
    fnLiteral += ",get server(){return app.getServer()}";
  if (hasTrace)
    fnLiteral += ",[ELYSIA_REQUEST_ID]:id";
  {
    let decoratorsLiteral = "";
    for (let key of Object.keys(app.singleton.decorator))
      decoratorsLiteral += `,'${key}':decorator['${key}']`;
    fnLiteral += decoratorsLiteral;
  }
  return fnLiteral += `}
`, fnLiteral;
}, createBunRouteHandler = (app, route) => {
  let hasTrace = !!app.event.trace?.length, hasHoc = !!app.extender.higherOrderFunctions.length, inference = sucrose(route.hooks, app.inference);
  inference = sucrose({ handler: route.handler }, inference);
  let fnLiteral = "const handler=data.handler,app=data.app,store=data.store,decorator=data.decorator,redirect=data.redirect,route=data.route,mapEarlyResponse=data.mapEarlyResponse," + allocateIf2("randomId=data.randomId,", hasTrace) + allocateIf2("ELYSIA_REQUEST_ID=data.ELYSIA_REQUEST_ID,", hasTrace) + allocateIf2("ELYSIA_TRACE=data.ELYSIA_TRACE,", hasTrace) + allocateIf2("trace=data.trace,", hasTrace) + allocateIf2("hoc=data.hoc,", hasHoc) + `status=data.status
`;
  if (app.event.request?.length)
    fnLiteral += `const onRequest=app.event.request.map(x=>x.fn)
`;
  fnLiteral += `${app.event.request?.find(isAsync) ? "async" : ""} function map(request){`;
  let needsQuery = inference.query || !!route.hooks.query || !!route.hooks.standaloneValidator?.find((x) => x.query);
  if (hasTrace || needsQuery || app.event.request?.length)
    fnLiteral += createContext(app, route, inference), fnLiteral += createOnRequestHandler(app), fnLiteral += "return handler(c)}";
  else
    fnLiteral += `return handler(${createContext(app, route, inference, !0)})}`;
  return fnLiteral += createHoc(app), Function("data", fnLiteral)({ app, handler: route.compile?.() ?? route.composed, redirect, status, hoc: app.extender.higherOrderFunctions.map((x) => x.fn), store: app.store, decorator: app.decorator, route: route.path, randomId: hasTrace ? randomId : void 0, ELYSIA_TRACE: hasTrace ? ELYSIA_TRACE : void 0, ELYSIA_REQUEST_ID: hasTrace ? ELYSIA_REQUEST_ID : void 0, trace: hasTrace ? app.event.trace?.map((x) => x?.fn ?? x) : void 0, mapEarlyResponse: mapEarlyResponse2 });
}, createNativeStaticHandler = (handle, hooks, set2) => {
  if (typeof handle === "function" || handle instanceof Blob)
    return;
  if (isHTMLBundle(handle))
    return () => handle;
  let response = mapResponse2(handle, set2 ?? { headers: {} });
  if (!hooks.parse?.length && !hooks.transform?.length && !hooks.beforeHandle?.length && !hooks.afterHandle?.length) {
    if (response instanceof Promise)
      return response.then((response2) => {
        if (!response2)
          return;
        if (!response2.headers.has("content-type"))
          response2.headers.append("content-type", "text/plain");
        return response2.clone();
      });
    if (!response.headers.has("content-type"))
      response.headers.append("content-type", "text/plain");
    return () => response.clone();
  }
}, websocket = { open(ws) {
  ws.data.open?.(ws);
}, message(ws, message) {
  ws.data.message?.(ws, message);
}, drain(ws) {
  ws.data.drain?.(ws);
}, close(ws, code, reason) {
  ws.data.close?.(ws, code, reason);
}, ping(ws) {
  ws.data.ping?.(ws);
}, pong(ws) {
  ws.data.pong?.(ws);
} };

class ElysiaWS {
  raw;
  data;
  body;
  constructor(raw, data, body = void 0) {
    this.raw = raw, this.data = data, this.body = body, this.validator = raw.data?.validator, this.sendText = raw.sendText.bind(raw), this.sendBinary = raw.sendBinary.bind(raw), this.close = raw.close.bind(raw), this.terminate = raw.terminate.bind(raw), this.publishText = raw.publishText.bind(raw), this.publishBinary = raw.publishBinary.bind(raw), this.subscribe = raw.subscribe.bind(raw), this.unsubscribe = raw.unsubscribe.bind(raw), this.isSubscribed = raw.isSubscribed.bind(raw), this.cork = raw.cork.bind(raw), this.remoteAddress = raw.remoteAddress, this.binaryType = raw.binaryType, this.data = raw.data, this.send = this.send.bind(this), this.ping = this.ping.bind(this), this.pong = this.pong.bind(this), this.publish = this.publish.bind(this);
  }
  send(data, compress) {
    if (Buffer.isBuffer(data))
      return this.raw.send(data, compress);
    if (this.validator?.Check(data) === !1)
      return this.raw.send(new ValidationError("message", this.validator, data).message);
    if (typeof data === "object")
      data = JSON.stringify(data);
    return this.raw.send(data, compress);
  }
  ping(data) {
    if (Buffer.isBuffer(data))
      return this.raw.ping(data);
    if (this.validator?.Check(data) === !1)
      return this.raw.send(new ValidationError("message", this.validator, data).message);
    if (typeof data === "object")
      data = JSON.stringify(data);
    return this.raw.ping(data);
  }
  pong(data) {
    if (Buffer.isBuffer(data))
      return this.raw.pong(data);
    if (this.validator?.Check(data) === !1)
      return this.raw.send(new ValidationError("message", this.validator, data).message);
    if (typeof data === "object")
      data = JSON.stringify(data);
    return this.raw.pong(data);
  }
  publish(topic, data, compress) {
    if (Buffer.isBuffer(data))
      return this.raw.publish(topic, data, compress);
    if (this.validator?.Check(data) === !1)
      return this.raw.send(new ValidationError("message", this.validator, data).message);
    if (typeof data === "object")
      data = JSON.stringify(data);
    return this.raw.publish(topic, data, compress);
  }
  sendText;
  sendBinary;
  close;
  terminate;
  publishText;
  publishBinary;
  subscribe;
  unsubscribe;
  isSubscribed;
  cork;
  remoteAddress;
  binaryType;
  get readyState() {
    return this.raw.readyState;
  }
  validator;
  ["~types"];
  get id() {
    return this.data.id;
  }
}
var createWSMessageParser = (parse2) => {
  let parsers = typeof parse2 === "function" ? [parse2] : parse2;
  return async function(ws, message) {
    if (typeof message === "string") {
      let start = message?.charCodeAt(0);
      if (start === 34 || start === 47 || start === 91 || start === 123)
        try {
          message = JSON.parse(message);
        } catch {}
      else if (isNumericString(message))
        message = +message;
      else if (message === "true")
        message = !0;
      else if (message === "false")
        message = !1;
      else if (message === "null")
        message = null;
    }
    if (parsers)
      for (let i = 0;i < parsers.length; i++) {
        let temp = parsers[i](ws, message);
        if (temp instanceof Promise)
          temp = await temp;
        if (temp !== void 0)
          return temp;
      }
    return message;
  };
}, createHandleWSResponse = (responseValidator) => {
  let handleWSResponse = (ws, data) => {
    if (data instanceof Promise)
      return data.then((data2) => handleWSResponse(ws, data2));
    if (Buffer.isBuffer(data))
      return ws.send(data.toString());
    if (data === void 0)
      return;
    let validateResponse = responseValidator ? responseValidator.provider === "standard" ? (data2) => responseValidator.schema["~standard"].validate(data2).issues : (data2) => responseValidator.Check(data2) === !1 : void 0, send = (datum) => {
      if (validateResponse && validateResponse(datum) === !1)
        return ws.send(new ValidationError("message", responseValidator, datum).message);
      if (typeof datum === "object")
        return ws.send(JSON.stringify(datum));
      ws.send(datum);
    };
    if (typeof data?.next !== "function")
      return void send(data);
    let init = data.next();
    if (init instanceof Promise)
      return (async () => {
        let first = await init;
        if (validateResponse && validateResponse(first))
          return ws.send(new ValidationError("message", responseValidator, first).message);
        if (send(first.value), !first.done)
          for await (let datum of data)
            send(datum);
      })();
    if (send(init.value), !init.done)
      for (let datum of data)
        send(datum);
  };
  return handleWSResponse;
}, optionalParam = /:.+?\?(?=\/|$)/, getPossibleParams = (path) => {
  let match = optionalParam.exec(path);
  if (!match)
    return [path];
  let routes = [], head = path.slice(0, match.index), param = match[0].slice(0, -1), tail = path.slice(match.index + match[0].length);
  routes.push(head.slice(0, -1)), routes.push(head + param);
  for (let fragment of getPossibleParams(tail)) {
    if (!fragment)
      continue;
    if (!fragment.startsWith("/:"))
      routes.push(head.slice(0, -1) + fragment);
    routes.push(head + param + fragment);
  }
  return routes;
}, isHTMLBundle = (handle) => typeof handle === "object" && handle !== null && (handle.toString() === "[object HTMLBundle]" || typeof handle.index === "string"), supportedMethods = { GET: !0, HEAD: !0, OPTIONS: !0, DELETE: !0, PATCH: !0, POST: !0, PUT: !0 }, mapRoutes = (app) => {
  if (!app.config.aot || !app.config.systemRouter)
    return;
  let routes = {}, add = (route, handler) => {
    let path = encodeURI(route.path);
    if (routes[path]) {
      if (!routes[path][route.method])
        routes[path][route.method] = handler;
    } else
      routes[path] = { [route.method]: handler };
  }, tree = app.routeTree;
  for (let route of app.router.history) {
    if (typeof route.handler !== "function")
      continue;
    let method = route.method;
    if (method === "GET" && `WS_${route.path}` in tree || method === "WS" || route.path.charCodeAt(route.path.length - 1) === 42 || !(method in supportedMethods))
      continue;
    if (method === "ALL") {
      if (!(`WS_${route.path}` in tree))
        routes[route.path] = route.hooks?.config?.mount ? route.hooks.trace || app.event.trace || app.extender.higherOrderFunctions ? createBunRouteHandler(app, route) : route.hooks.mount || route.handler : route.handler;
      continue;
    }
    let compiled, handler = app.config.precompile ? createBunRouteHandler(app, route) : (request) => {
      if (compiled)
        return compiled(request);
      return (compiled = createBunRouteHandler(app, route))(request);
    };
    for (let path of getPossibleParams(route.path))
      add({ method, path }, handler);
  }
  return routes;
}, mergeRoutes = (r1, r2) => {
  if (!r2)
    return r1;
  for (let key of Object.keys(r2)) {
    if (r1[key] === r2[key])
      continue;
    if (!r1[key]) {
      r1[key] = r2[key];
      continue;
    }
    if (r1[key] && r2[key]) {
      if (typeof r1[key] === "function" || r1[key] instanceof Response) {
        r1[key] = r2[key];
        continue;
      }
      r1[key] = { ...r1[key], ...r2[key] };
    }
  }
  return r1;
}, BunAdapter = { ...WebStandardAdapter, name: "bun", handler: { mapResponse: mapResponse2, mapEarlyResponse: mapEarlyResponse2, mapCompactResponse: mapCompactResponse2, createStaticHandler: createStaticHandler2, createNativeStaticHandler }, composeHandler: { ...WebStandardAdapter.composeHandler, headers: hasHeaderShorthand ? `c.headers=c.request.headers.toJSON()
` : `c.headers={}
for(const [k,v] of c.request.headers.entries())c.headers[k]=v
` }, listen(app) {
  return (options, callback) => {
    if (typeof Bun > "u")
      throw Error(".listen() is designed to run on Bun only. If you are running Elysia in other environment please use a dedicated plugin or export the handler via Elysia.fetch");
    if (app.compile(), typeof options === "string") {
      if (!isNumericString(options))
        throw Error("Port must be a numeric value");
      options = parseInt(options);
    }
    let createStaticRoute = (iterator, { withAsync = !1 } = {}) => {
      let staticRoutes = {}, ops = [];
      for (let [path, route] of Object.entries(iterator))
        if (path = encodeURI(path), supportPerMethodInlineHandler) {
          if (!route)
            continue;
          for (let [method, value] of Object.entries(route)) {
            if (!value || !(method in supportedMethods))
              continue;
            if (value instanceof Promise) {
              if (withAsync) {
                if (!staticRoutes[path])
                  staticRoutes[path] = {};
                ops.push(value.then((awaited) => {
                  if (awaited instanceof Response)
                    staticRoutes[path][method] = awaited;
                  if (isHTMLBundle(awaited))
                    staticRoutes[path][method] = awaited;
                }));
              }
              continue;
            }
            if (!(value instanceof Response) && !isHTMLBundle(value))
              continue;
            if (!staticRoutes[path])
              staticRoutes[path] = {};
            staticRoutes[path][method] = value;
          }
        } else {
          if (!route)
            continue;
          if (route instanceof Promise) {
            if (withAsync) {
              if (!staticRoutes[path])
                staticRoutes[path] = {};
              ops.push(route.then((awaited) => {
                if (awaited instanceof Response)
                  staticRoutes[path] = awaited;
              }));
            }
            continue;
          }
          if (!(route instanceof Response))
            continue;
          staticRoutes[path] = route;
        }
      if (withAsync)
        return Promise.all(ops).then(() => staticRoutes);
      return staticRoutes;
    }, serve = typeof options === "object" ? { development: !isProduction, reusePort: !0, idleTimeout: 30, ...app.config.serve || {}, ...options || {}, routes: mergeRoutes(mergeRoutes(createStaticRoute(app.router.response), mapRoutes(app)), app.config.serve?.routes), websocket: { ...app.config.websocket || {}, ...websocket || {}, ...options.websocket || {} }, fetch: app.fetch } : { development: !isProduction, reusePort: !0, idleTimeout: 30, ...app.config.serve || {}, routes: mergeRoutes(mergeRoutes(createStaticRoute(app.router.response), mapRoutes(app)), app.config.serve?.routes), websocket: { ...app.config.websocket || {}, ...websocket || {} }, port: options, fetch: app.fetch };
    if (app.server = Bun.serve(serve), app.event.start)
      for (let i = 0;i < app.event.start.length; i++)
        app.event.start[i].fn(app);
    if (callback)
      callback(app.server);
    process.on("beforeExit", async () => {
      if (app.server) {
        if (await app.server.stop?.(), app.server = null, app.event.stop)
          for (let i = 0;i < app.event.stop.length; i++)
            app.event.stop[i].fn(app);
      }
    }), app.promisedModules.then(async () => {
      app.server?.reload({ ...serve, fetch: app.fetch, routes: mergeRoutes(mergeRoutes(await createStaticRoute(app.router.response, { withAsync: !0 }), mapRoutes(app)), app.config.serve?.routes) }), Bun?.gc(!1);
    });
  };
}, async stop(app, closeActiveConnections) {
  if (app.server) {
    if (await app.server.stop(closeActiveConnections), app.server = null, app.event.stop?.length)
      for (let i = 0;i < app.event.stop.length; i++)
        app.event.stop[i].fn(app);
  } else
    console.log("Elysia isn't running. Call `app.listen` to start the server.", Error().stack);
}, ws(app, path, options) {
  let { parse: parse2, body, response, ...rest } = options, messageValidator = getSchemaValidator(body, { modules: app.definitions.typebox, models: app.definitions.type, normalize: app.config.normalize }), validateMessage = messageValidator ? messageValidator.provider === "standard" ? (data) => messageValidator.schema["~standard"].validate(data).issues : (data) => messageValidator.Check(data) === !1 : void 0, responseValidator = getSchemaValidator(response, { modules: app.definitions.typebox, models: app.definitions.type, normalize: app.config.normalize });
  app.route("WS", path, async (context) => {
    let server = context.server ?? app.server, { set: set2, path: path2, qi, headers, query, params } = context;
    if (context.validator = responseValidator, options.upgrade) {
      if (typeof options.upgrade === "function") {
        let temp = options.upgrade(context);
        if (temp instanceof Promise)
          await temp;
      } else if (options.upgrade)
        Object.assign(set2.headers, options.upgrade);
    }
    if (set2.cookie && isNotEmpty(set2.cookie)) {
      let cookie = serializeCookie(set2.cookie);
      if (cookie)
        set2.headers["set-cookie"] = cookie;
    }
    if (set2.headers["set-cookie"] && Array.isArray(set2.headers["set-cookie"]))
      set2.headers = parseSetCookies(new Headers(set2.headers), set2.headers["set-cookie"]);
    let handleResponse3 = createHandleWSResponse(responseValidator), parseMessage = createWSMessageParser(parse2), _id;
    if (typeof options.beforeHandle === "function") {
      let result = options.beforeHandle(context);
      if (result instanceof Promise)
        await result;
    }
    let errorHandlers = [...options.error ? Array.isArray(options.error) ? options.error : [options.error] : [], ...(app.event.error ?? []).map((x) => typeof x === "function" ? x : x.fn)].filter((x) => x), hasCustomErrorHandlers = errorHandlers.length > 0, handleErrors = !hasCustomErrorHandlers ? () => {} : async (ws, error) => {
      for (let handleError of errorHandlers) {
        let response2 = handleError(Object.assign(context, { error }));
        if (response2 instanceof Promise)
          response2 = await response2;
        if (await handleResponse3(ws, response2), response2)
          break;
      }
    };
    if (server?.upgrade(context.request, { headers: isNotEmpty(set2.headers) ? set2.headers : void 0, data: { ...context, get id() {
      if (_id)
        return _id;
      return _id = randomId();
    }, validator: responseValidator, ping(ws, data) {
      options.ping?.(ws, data);
    }, pong(ws, data) {
      options.pong?.(ws, data);
    }, open: async (ws) => {
      try {
        await handleResponse3(ws, options.open?.(new ElysiaWS(ws, context)));
      } catch (error) {
        handleErrors(ws, error);
      }
    }, message: async (ws, _message) => {
      let message = await parseMessage(ws, _message);
      if (validateMessage && validateMessage(message)) {
        let validationError = new ValidationError("message", messageValidator, message);
        if (!hasCustomErrorHandlers)
          return void ws.send(validationError.message);
        return handleErrors(ws, validationError);
      }
      try {
        await handleResponse3(ws, options.message?.(new ElysiaWS(ws, context, message), message));
      } catch (error) {
        handleErrors(ws, error);
      }
    }, drain: async (ws) => {
      try {
        await handleResponse3(ws, options.drain?.(new ElysiaWS(ws, context)));
      } catch (error) {
        handleErrors(ws, error);
      }
    }, close: async (ws, code, reason) => {
      try {
        await handleResponse3(ws, options.close?.(new ElysiaWS(ws, context), code, reason));
      } catch (error) {
        handleErrors(ws, error);
      }
    } } }))
      return;
    return status(400, "Expected a websocket connection");
  }, { ...rest, websocket: options });
} }, injectDefaultValues = (typeChecker, obj) => {
  let schema = typeChecker.schema;
  if (!schema)
    return;
  if (schema.$defs?.[schema.$ref])
    schema = schema.$defs[schema.$ref];
  if (!schema?.properties)
    return;
  for (let [key, keySchema] of Object.entries(schema.properties))
    obj[key] ??= keySchema.default;
}, createDynamicHandler = (app) => {
  let { mapResponse: mapResponse3, mapEarlyResponse: mapEarlyResponse3 } = app["~adapter"].handler, defaultHeader = app.setHeaders;
  return async (request) => {
    let url = request.url, s = url.indexOf("/", 11), qi = url.indexOf("?", s + 1), path = qi === -1 ? url.substring(s) : url.substring(s, qi), set2 = { cookie: {}, status: 200, headers: defaultHeader ? { ...defaultHeader } : {} }, context = Object.assign({}, app.singleton.decorator, { set: set2, store: app.singleton.store, request, path, qi, error: status, status, redirect });
    try {
      if (app.event.request)
        for (let i = 0;i < app.event.request.length; i++) {
          let onRequest = app.event.request[i].fn, response2 = onRequest(context);
          if (response2 instanceof Promise)
            response2 = await response2;
          if (response2 = mapEarlyResponse3(response2, set2), response2)
            return context.response = response2;
        }
      let methodKey = request.method === "GET" && request.headers.get("upgrade")?.toLowerCase() === "websocket" ? "WS" : request.method, handler = app.router.dynamic.find(request.method, path) ?? app.router.dynamic.find(methodKey, path) ?? app.router.dynamic.find("ALL", path);
      if (!handler)
        throw context.query = qi === -1 ? {} : parseQuery(url.substring(qi + 1)), new NotFoundError;
      let { handle, hooks, validator, content, route } = handler.store, body;
      if (request.method !== "GET" && request.method !== "HEAD")
        if (content)
          switch (content) {
            case "application/json":
              body = await request.json();
              break;
            case "text/plain":
              body = await request.text();
              break;
            case "application/x-www-form-urlencoded":
              body = parseQuery(await request.text());
              break;
            case "application/octet-stream":
              body = await request.arrayBuffer();
              break;
            case "multipart/form-data": {
              body = {};
              let form2 = await request.formData();
              for (let key of form2.keys()) {
                if (body[key])
                  continue;
                let value = form2.getAll(key);
                if (value.length === 1)
                  body[key] = value[0];
                else
                  body[key] = value;
              }
              break;
            }
          }
        else {
          let contentType;
          if (request.body)
            contentType = request.headers.get("content-type");
          if (contentType) {
            let index = contentType.indexOf(";");
            if (index !== -1)
              contentType = contentType.slice(0, index);
            if (context.contentType = contentType, hooks.parse)
              for (let i = 0;i < hooks.parse.length; i++) {
                let hook = hooks.parse[i].fn;
                if (typeof hook === "string")
                  switch (hook) {
                    case "json":
                    case "application/json":
                      body = await request.json();
                      break;
                    case "text":
                    case "text/plain":
                      body = await request.text();
                      break;
                    case "urlencoded":
                    case "application/x-www-form-urlencoded":
                      body = parseQuery(await request.text());
                      break;
                    case "arrayBuffer":
                    case "application/octet-stream":
                      body = await request.arrayBuffer();
                      break;
                    case "formdata":
                    case "multipart/form-data": {
                      body = {};
                      let form2 = await request.formData();
                      for (let key of form2.keys()) {
                        if (body[key])
                          continue;
                        let value = form2.getAll(key);
                        if (value.length === 1)
                          body[key] = value[0];
                        else
                          body[key] = value;
                      }
                      break;
                    }
                    default: {
                      let parser = app["~parser"][hook];
                      if (parser) {
                        let temp = parser(context, contentType);
                        if (temp instanceof Promise)
                          temp = await temp;
                        if (temp) {
                          body = temp;
                          break;
                        }
                      }
                      break;
                    }
                  }
                else {
                  let temp = hook(context, contentType);
                  if (temp instanceof Promise)
                    temp = await temp;
                  if (temp) {
                    body = temp;
                    break;
                  }
                }
              }
            if (delete context.contentType, body === void 0)
              switch (contentType) {
                case "application/json":
                  body = await request.json();
                  break;
                case "text/plain":
                  body = await request.text();
                  break;
                case "application/x-www-form-urlencoded":
                  body = parseQuery(await request.text());
                  break;
                case "application/octet-stream":
                  body = await request.arrayBuffer();
                  break;
                case "multipart/form-data": {
                  body = {};
                  let form2 = await request.formData();
                  for (let key of form2.keys()) {
                    if (body[key])
                      continue;
                    let value = form2.getAll(key);
                    if (value.length === 1)
                      body[key] = value[0];
                    else
                      body[key] = value;
                  }
                  break;
                }
              }
          }
        }
      context.route = route, context.body = body, context.params = handler?.params || void 0, context.query = qi === -1 ? {} : parseQuery(url.substring(qi + 1)), context.headers = {};
      for (let [key, value] of request.headers.entries())
        context.headers[key] = value;
      let cookieMeta = { domain: app.config.cookie?.domain ?? validator?.cookie?.config.domain, expires: app.config.cookie?.expires ?? validator?.cookie?.config.expires, httpOnly: app.config.cookie?.httpOnly ?? validator?.cookie?.config.httpOnly, maxAge: app.config.cookie?.maxAge ?? validator?.cookie?.config.maxAge, path: app.config.cookie?.path ?? validator?.cookie?.config.path, priority: app.config.cookie?.priority ?? validator?.cookie?.config.priority, partitioned: app.config.cookie?.partitioned ?? validator?.cookie?.config.partitioned, sameSite: app.config.cookie?.sameSite ?? validator?.cookie?.config.sameSite, secure: app.config.cookie?.secure ?? validator?.cookie?.config.secure, secrets: app.config.cookie?.secrets ?? validator?.cookie?.config.secrets, sign: app.config.cookie?.sign ?? validator?.cookie?.config.sign }, cookieHeaderValue = request.headers.get("cookie");
      context.cookie = await parseCookie(context.set, cookieHeaderValue, cookieMeta);
      let headerValidator = validator?.createHeaders?.();
      if (headerValidator)
        injectDefaultValues(headerValidator, context.headers);
      let paramsValidator = validator?.createParams?.();
      if (paramsValidator)
        injectDefaultValues(paramsValidator, context.params);
      let queryValidator = validator?.createQuery?.();
      if (queryValidator)
        injectDefaultValues(queryValidator, context.query);
      if (hooks.transform)
        for (let i = 0;i < hooks.transform.length; i++) {
          let hook = hooks.transform[i], response2 = hook.fn(context);
          if (response2 instanceof Promise)
            response2 = await response2;
          if (response2 instanceof ElysiaCustomStatusResponse) {
            let result = mapEarlyResponse3(response2, context.set);
            if (result)
              return context.response = result;
          }
          if (hook.subType === "derive")
            Object.assign(context, response2);
        }
      if (validator) {
        if (headerValidator) {
          let _header = structuredClone(context.headers);
          for (let [key, value] of request.headers)
            _header[key] = value;
          if (validator.headers.Check(_header) === !1)
            throw new ValidationError("header", validator.headers, _header);
        } else if (validator.headers?.Decode)
          context.headers = validator.headers.Decode(context.headers);
        if (paramsValidator?.Check(context.params) === !1)
          throw new ValidationError("params", validator.params, context.params);
        else if (validator.params?.Decode)
          context.params = validator.params.Decode(context.params);
        if (validator.query?.schema) {
          let schema = validator.query.schema;
          if (schema.$defs?.[schema.$ref])
            schema = schema.$defs[schema.$ref];
          let properties = schema.properties;
          for (let property of Object.keys(properties)) {
            let value = properties[property];
            if ((value.type === "array" || value.items?.type === "string") && typeof context.query[property] === "string" && context.query[property])
              context.query[property] = context.query[property].split(",");
          }
        }
        if (queryValidator?.Check(context.query) === !1)
          throw new ValidationError("query", validator.query, context.query);
        else if (validator.query?.Decode)
          context.query = validator.query.Decode(context.query);
        if (validator.createCookie?.()) {
          let cookieValue = {};
          for (let [key, value] of Object.entries(context.cookie))
            cookieValue[key] = value.value;
          if (validator.cookie.Check(cookieValue) === !1)
            throw new ValidationError("cookie", validator.cookie, cookieValue);
          else if (validator.cookie?.Decode)
            cookieValue = validator.cookie.Decode(cookieValue);
        }
        if (validator.createBody?.()?.Check(body) === !1)
          throw new ValidationError("body", validator.body, body);
        else if (validator.body?.Decode)
          context.body = validator.body.Decode(body);
      }
      if (hooks.beforeHandle)
        for (let i = 0;i < hooks.beforeHandle.length; i++) {
          let hook = hooks.beforeHandle[i], response2 = hook.fn(context);
          if (response2 instanceof Promise)
            response2 = await response2;
          if (response2 instanceof ElysiaCustomStatusResponse) {
            let result = mapEarlyResponse3(response2, context.set);
            if (result)
              return context.response = result;
          }
          if (hook.subType === "resolve") {
            Object.assign(context, response2);
            continue;
          }
          if (response2 !== void 0) {
            if (context.response = response2, hooks.afterHandle)
              for (let i2 = 0;i2 < hooks.afterHandle.length; i2++) {
                let newResponse = hooks.afterHandle[i2].fn(context);
                if (newResponse instanceof Promise)
                  newResponse = await newResponse;
                if (newResponse)
                  response2 = newResponse;
              }
            let result = mapEarlyResponse3(response2, context.set);
            if (result)
              return context.response = result;
          }
        }
      let response = typeof handle === "function" ? handle(context) : handle;
      if (response instanceof Promise)
        response = await response;
      if (!hooks.afterHandle?.length) {
        let isCustomStatuResponse = response instanceof ElysiaCustomStatusResponse, status2 = isCustomStatuResponse ? response.code : set2.status ? typeof set2.status === "string" ? StatusMap[set2.status] : set2.status : 200;
        if (isCustomStatuResponse)
          set2.status = status2, response = response.response;
        let responseValidator = validator?.createResponse?.()?.[status2];
        if (responseValidator?.Check(response) === !1)
          if (responseValidator?.Clean) {
            let temp = responseValidator.Clean(response);
            if (responseValidator?.Check(temp) === !1)
              throw new ValidationError("response", responseValidator, response);
            response = temp;
          } else
            throw new ValidationError("response", responseValidator, response);
        if (responseValidator?.Encode)
          response = responseValidator.Encode(response);
        if (responseValidator?.Clean)
          response = responseValidator.Clean(response);
      } else {
        context.response = response;
        for (let i = 0;i < hooks.afterHandle.length; i++) {
          let response2 = hooks.afterHandle[i].fn(context);
          if (response2 instanceof Promise)
            response2 = await response2;
          let isCustomStatuResponse = response2 instanceof ElysiaCustomStatusResponse, status2 = isCustomStatuResponse ? response2.code : set2.status ? typeof set2.status === "string" ? StatusMap[set2.status] : set2.status : 200;
          if (isCustomStatuResponse)
            set2.status = status2, response2 = response2.response;
          let responseValidator = validator?.createResponse?.()?.[status2];
          if (responseValidator?.Check(response2) === !1)
            if (responseValidator?.Clean) {
              let temp = responseValidator.Clean(response2);
              if (responseValidator?.Check(temp) === !1)
                throw new ValidationError("response", responseValidator, response2);
              response2 = temp;
            } else
              throw new ValidationError("response", responseValidator, response2);
          if (responseValidator?.Encode)
            context.response = response2 = responseValidator.Encode(response2);
          if (responseValidator?.Clean)
            context.response = response2 = responseValidator.Clean(response2);
          let result = mapEarlyResponse3(response2, context.set);
          if (result !== void 0)
            return context.response = result;
        }
      }
      if (context.set.cookie && cookieMeta?.sign) {
        let secret = !cookieMeta.secrets ? void 0 : typeof cookieMeta.secrets === "string" ? cookieMeta.secrets : cookieMeta.secrets[0];
        if (cookieMeta.sign === !0) {
          if (secret)
            for (let [key, cookie] of Object.entries(context.set.cookie))
              context.set.cookie[key].value = await signCookie(cookie.value, secret);
        } else {
          let properties = validator?.cookie?.schema?.properties;
          if (secret)
            for (let name of cookieMeta.sign) {
              if (!(name in properties))
                continue;
              if (context.set.cookie[name]?.value)
                context.set.cookie[name].value = await signCookie(context.set.cookie[name].value, secret);
            }
        }
      }
      return mapResponse3(context.response = response, context.set);
    } catch (error) {
      let reportedError = error instanceof TransformDecodeError && error.error ? error.error : error;
      return app.handleError(context, reportedError);
    } finally {
      if (app.event.afterResponse)
        setImmediate(async () => {
          for (let afterResponse of app.event.afterResponse)
            await afterResponse.fn(context);
        });
    }
  };
}, createDynamicErrorHandler = (app) => {
  let { mapResponse: mapResponse3 } = app["~adapter"].handler;
  return async (context, error) => {
    let errorContext = Object.assign(context, { error, code: error.code });
    if (errorContext.set = context.set, typeof error?.toResponse === "function" && !(error instanceof ValidationError) && !(error instanceof TransformDecodeError))
      try {
        let raw = error.toResponse();
        if (typeof raw?.then === "function")
          raw = await raw;
        if (raw instanceof Response)
          context.set.status = raw.status;
        context.response = raw;
      } catch (toResponseError) {}
    if (!context.response && app.event.error)
      for (let i = 0;i < app.event.error.length; i++) {
        let response = app.event.error[i].fn(errorContext);
        if (response instanceof Promise)
          response = await response;
        if (response !== void 0 && response !== null)
          return context.response = mapResponse3(response, context.set);
      }
    if (context.response) {
      if (app.event.mapResponse)
        for (let i = 0;i < app.event.mapResponse.length; i++) {
          let response = app.event.mapResponse[i].fn(errorContext);
          if (response instanceof Promise)
            response = await response;
          if (response !== void 0 && response !== null)
            context.response = response;
        }
      return mapResponse3(context.response, context.set);
    }
    return context.set.status = error.status ?? 500, mapResponse3(typeof error.cause === "string" ? error.cause : error.message, context.set);
  };
};

class Elysia {
  config;
  server = null;
  dependencies = {};
  "~Prefix" = "";
  "~Singleton" = null;
  "~Definitions" = null;
  "~Metadata" = null;
  "~Ephemeral" = null;
  "~Volatile" = null;
  "~Routes" = null;
  singleton = { decorator: {}, store: {}, derive: {}, resolve: {} };
  get store() {
    return this.singleton.store;
  }
  get decorator() {
    return this.singleton.decorator;
  }
  definitions = { typebox: t.Module({}), type: {}, error: {} };
  extender = { macro: {}, higherOrderFunctions: [] };
  validator = { global: null, scoped: null, local: null, getCandidate() {
    if (!this.global && !this.scoped && !this.local)
      return { body: void 0, headers: void 0, params: void 0, query: void 0, cookie: void 0, response: void 0 };
    return mergeSchemaValidator(mergeSchemaValidator(this.global, this.scoped), this.local);
  } };
  standaloneValidator = { global: null, scoped: null, local: null };
  event = {};
  telemetry;
  router = { "~http": void 0, get http() {
    if (!this["~http"])
      this["~http"] = new _({ lazy: !0, onParam: import_fast_decode_uri_component4.default });
    return this["~http"];
  }, "~dynamic": void 0, get dynamic() {
    if (!this["~dynamic"])
      this["~dynamic"] = new _({ onParam: import_fast_decode_uri_component4.default });
    return this["~dynamic"];
  }, static: {}, response: {}, history: [] };
  routeTree = {};
  get routes() {
    return this.router.history;
  }
  getGlobalRoutes() {
    return this.router.history;
  }
  getGlobalDefinitions() {
    return this.definitions;
  }
  inference = { body: !1, cookie: !1, headers: !1, query: !1, set: !1, server: !1, path: !1, route: !1, url: !1 };
  getServer() {
    return this.server;
  }
  getParent() {
    return null;
  }
  "~parser" = {};
  _promisedModules;
  get promisedModules() {
    if (!this._promisedModules)
      this._promisedModules = new PromiseGroup(console.error, () => {});
    return this._promisedModules;
  }
  constructor(config = {}) {
    if (config.tags)
      if (!config.detail)
        config.detail = { tags: config.tags };
      else
        config.detail.tags = config.tags;
    if (this.config = { aot: env2.ELYSIA_AOT !== "false", nativeStaticResponse: !0, systemRouter: !0, encodeSchema: !0, normalize: !0, ...config, prefix: config.prefix ? config.prefix.charCodeAt(0) === 47 ? config.prefix : `/${config.prefix}` : void 0, cookie: { path: "/", ...config?.cookie }, experimental: config?.experimental ?? {}, seed: config?.seed === void 0 ? "" : config?.seed }, this["~adapter"] = config.adapter ?? (typeof Bun < "u" ? BunAdapter : WebStandardAdapter), config?.analytic && (config?.name || config?.seed !== void 0))
      this.telemetry = { stack: Error().stack };
  }
  "~adapter";
  env(model, _env = env2) {
    if (getSchemaValidator(model, { modules: this.definitions.typebox, dynamic: !0, additionalProperties: !0, coerce: !0, sanitize: () => this.config.sanitize }).Check(_env) === !1) {
      let error = new ValidationError("env", model, _env);
      throw Error(error.all.map((x) => x.summary).join(`
`));
    }
    return this;
  }
  wrap(fn) {
    return this.extender.higherOrderFunctions.push({ checksum: checksum(JSON.stringify({ name: this.config.name, seed: this.config.seed, content: fn.toString() })), fn }), this;
  }
  get models() {
    let models = {};
    for (let name of Object.keys(this.definitions.type))
      models[name] = getSchemaValidator(this.definitions.typebox.Import(name));
    return models.modules = this.definitions.typebox, models;
  }
  add(method, path, handle, localHook, options) {
    let skipPrefix = options?.skipPrefix ?? !1, allowMeta = options?.allowMeta ?? !1;
    localHook ??= {}, this.applyMacro(localHook);
    let standaloneValidators = [];
    if (localHook.standaloneValidator)
      standaloneValidators = standaloneValidators.concat(localHook.standaloneValidator);
    if (this.standaloneValidator.local)
      standaloneValidators = standaloneValidators.concat(this.standaloneValidator.local);
    if (this.standaloneValidator.scoped)
      standaloneValidators = standaloneValidators.concat(this.standaloneValidator.scoped);
    if (this.standaloneValidator.global)
      standaloneValidators = standaloneValidators.concat(this.standaloneValidator.global);
    if (path !== "" && path.charCodeAt(0) !== 47)
      path = "/" + path;
    if (this.config.prefix && !skipPrefix)
      path = this.config.prefix + path;
    if (localHook?.type)
      switch (localHook.type) {
        case "text":
          localHook.type = "text/plain";
          break;
        case "json":
          localHook.type = "application/json";
          break;
        case "formdata":
          localHook.type = "multipart/form-data";
          break;
        case "urlencoded":
          localHook.type = "application/x-www-form-urlencoded";
          break;
        case "arrayBuffer":
          localHook.type = "application/octet-stream";
          break;
        default:
          break;
      }
    let instanceValidator = this.validator.getCandidate(), cloned = { body: localHook?.body ?? instanceValidator?.body, headers: localHook?.headers ?? instanceValidator?.headers, params: localHook?.params ?? instanceValidator?.params, query: localHook?.query ?? instanceValidator?.query, cookie: localHook?.cookie ?? instanceValidator?.cookie, response: localHook?.response ?? instanceValidator?.response }, shouldPrecompile = this.config.precompile === !0 || typeof this.config.precompile === "object" && this.config.precompile.compose === !0, createValidator = () => {
      let models = this.definitions.type, dynamic = !this.config.aot, normalize = this.config.normalize, modules = this.definitions.typebox, sanitize2 = () => this.config.sanitize, cookieValidator = () => {
        if (cloned.cookie || standaloneValidators.find((x) => x.cookie))
          return getCookieValidator({ modules, validator: cloned.cookie, defaultConfig: this.config.cookie, normalize, config: cloned.cookie?.config ?? {}, dynamic, models, validators: standaloneValidators.map((x) => x.cookie), sanitize: sanitize2 });
      };
      return shouldPrecompile ? { body: getSchemaValidator(cloned.body, { modules, dynamic, models, normalize, additionalCoerce: coercePrimitiveRoot(), validators: standaloneValidators.map((x) => x.body), sanitize: sanitize2 }), headers: getSchemaValidator(cloned.headers, { modules, dynamic, models, additionalProperties: !0, coerce: !0, additionalCoerce: stringToStructureCoercions(), validators: standaloneValidators.map((x) => x.headers), sanitize: sanitize2 }), params: getSchemaValidator(cloned.params, { modules, dynamic, models, coerce: !0, additionalCoerce: stringToStructureCoercions(), validators: standaloneValidators.map((x) => x.params), sanitize: sanitize2 }), query: getSchemaValidator(cloned.query, { modules, dynamic, models, normalize, coerce: !0, additionalCoerce: queryCoercions(), validators: standaloneValidators.map((x) => x.query), sanitize: sanitize2 }), cookie: cookieValidator(), response: getResponseSchemaValidator(cloned.response, { modules, dynamic, models, normalize, validators: standaloneValidators.map((x) => x.response), sanitize: sanitize2 }) } : { createBody() {
        if (this.body)
          return this.body;
        return this.body = getSchemaValidator(cloned.body, { modules, dynamic, models, normalize, additionalCoerce: coercePrimitiveRoot(), validators: standaloneValidators.map((x) => x.body), sanitize: sanitize2 });
      }, createHeaders() {
        if (this.headers)
          return this.headers;
        return this.headers = getSchemaValidator(cloned.headers, { modules, dynamic, models, normalize, additionalProperties: !normalize, coerce: !0, additionalCoerce: stringToStructureCoercions(), validators: standaloneValidators.map((x) => x.headers), sanitize: sanitize2 });
      }, createParams() {
        if (this.params)
          return this.params;
        return this.params = getSchemaValidator(cloned.params, { modules, dynamic, models, normalize, coerce: !0, additionalCoerce: stringToStructureCoercions(), validators: standaloneValidators.map((x) => x.params), sanitize: sanitize2 });
      }, createQuery() {
        if (this.query)
          return this.query;
        return this.query = getSchemaValidator(cloned.query, { modules, dynamic, models, normalize, coerce: !0, additionalCoerce: queryCoercions(), validators: standaloneValidators.map((x) => x.query), sanitize: sanitize2 });
      }, createCookie() {
        if (this.cookie)
          return this.cookie;
        return this.cookie = cookieValidator();
      }, createResponse() {
        if (this.response)
          return this.response;
        return this.response = getResponseSchemaValidator(cloned.response, { modules, dynamic, models, normalize, validators: standaloneValidators.map((x) => x.response), sanitize: sanitize2 });
      } };
    };
    if (instanceValidator.body || instanceValidator.cookie || instanceValidator.headers || instanceValidator.params || instanceValidator.query || instanceValidator.response)
      localHook = mergeHook(localHook, instanceValidator);
    if (localHook.tags)
      if (!localHook.detail)
        localHook.detail = { tags: localHook.tags };
      else
        localHook.detail.tags = localHook.tags;
    if (isNotEmpty(this.config.detail))
      localHook.detail = mergeDeep(Object.assign({}, this.config.detail), localHook.detail);
    let hooks = isNotEmpty(this.event) ? mergeHook(this.event, localHookToLifeCycleStore(localHook)) : { ...lifeCycleToArray(localHookToLifeCycleStore(localHook)) };
    if (standaloneValidators.length)
      Object.assign(hooks, { standaloneValidator: standaloneValidators });
    if (this.config.aot === !1) {
      let validator = createValidator();
      this.router.dynamic.add(method, path, { validator, hooks, content: localHook?.type, handle, route: path });
      let encoded = encodePath(path, { dynamic: !0 });
      if (path !== encoded)
        this.router.dynamic.add(method, encoded, { validator, hooks, content: localHook?.type, handle, route: path });
      if (!this.config.strictPath) {
        let loosePath = getLoosePath(path);
        this.router.dynamic.add(method, loosePath, { validator, hooks, content: localHook?.type, handle, route: path });
        let encoded2 = encodePath(loosePath);
        if (loosePath !== encoded2)
          this.router.dynamic.add(method, loosePath, { validator, hooks, content: localHook?.type, handle, route: path });
      }
      this.router.history.push({ method, path, composed: null, handler: handle, compile: void 0, hooks });
      return;
    }
    let adapter = this["~adapter"].handler, nativeStaticHandler = typeof handle !== "function" ? () => {
      let context = { redirect, request: this["~adapter"].isWebStandard ? new Request(`http://ely.sia${path}`, { method }) : void 0, server: null, set: { headers: Object.assign({}, this.setHeaders) }, status, store: this.store };
      try {
        this.event.request?.map((x) => {
          if (typeof x.fn === "function")
            return x.fn(context);
          if (typeof x === "function")
            return x(context);
        });
      } catch (error) {
        let res;
        if (context.error = error, this.event.error?.some((x) => {
          if (typeof x.fn === "function")
            return res = x.fn(context);
          if (typeof x === "function")
            return res = x(context);
        }), res !== void 0)
          handle = res;
      }
      let fn = adapter.createNativeStaticHandler?.(handle, hooks, context.set);
      return fn instanceof Promise ? fn.then((fn2) => {
        if (fn2)
          return fn2;
      }) : fn?.();
    } : void 0, useNativeStaticResponse = this.config.nativeStaticResponse === !0, addResponsePath = (path2) => {
      if (!useNativeStaticResponse || !nativeStaticHandler)
        return;
      if (supportPerMethodInlineHandler)
        if (this.router.response[path2])
          this.router.response[path2][method] = nativeStaticHandler();
        else
          this.router.response[path2] = { [method]: nativeStaticHandler() };
      else
        this.router.response[path2] = nativeStaticHandler();
    };
    addResponsePath(path);
    let compile2 = () => {
      let compiled = composeHandler({ app: this, path, method, hooks, validator: createValidator(), handler: typeof handle !== "function" && typeof adapter.createStaticHandler !== "function" ? () => handle : handle, allowMeta, inference: this.inference });
      if (this.router.history[index])
        this.router.history[index].composed = compiled;
      return compiled;
    }, oldIndex;
    if (`${method}_${path}` in this.routeTree)
      for (let i = 0;i < this.router.history.length; i++) {
        let route2 = this.router.history[i];
        if (route2.path === path && route2.method === method) {
          oldIndex = i;
          break;
        }
      }
    else
      this.routeTree[`${method}_${path}`] = this.router.history.length;
    let index = oldIndex ?? this.router.history.length, route = this.router.history, mainHandler = shouldPrecompile ? compile2() : (ctx) => (route[index].composed = compile2())(ctx);
    if (oldIndex !== void 0)
      this.router.history[oldIndex] = Object.assign({ method, path, composed: mainHandler, compile: compile2, handler: handle, hooks }, standaloneValidators.length ? { standaloneValidators } : void 0, localHook.webSocket ? { websocket: localHook.websocket } : void 0);
    else
      this.router.history.push(Object.assign({ method, path, composed: mainHandler, compile: compile2, handler: handle, hooks }, localHook.webSocket ? { websocket: localHook.websocket } : void 0));
    let handler = { handler: shouldPrecompile ? route[index].composed : void 0, compile() {
      return this.handler = compile2();
    } }, staticRouter = this.router.static, isStaticPath = path.indexOf(":") === -1 && path.indexOf("*") === -1;
    if (method === "WS") {
      if (isStaticPath) {
        if (path in staticRouter)
          staticRouter[path][method] = index;
        else
          staticRouter[path] = { [method]: index };
        return;
      }
      if (this.router.http.add("WS", path, handler), !this.config.strictPath)
        this.router.http.add("WS", getLoosePath(path), handler);
      let encoded = encodePath(path, { dynamic: !0 });
      if (path !== encoded)
        this.router.http.add("WS", encoded, handler);
      return;
    }
    if (isStaticPath) {
      if (path in staticRouter)
        staticRouter[path][method] = index;
      else
        staticRouter[path] = { [method]: index };
      if (!this.config.strictPath)
        addResponsePath(getLoosePath(path));
    } else {
      if (this.router.http.add(method, path, handler), !this.config.strictPath) {
        let loosePath = getLoosePath(path);
        addResponsePath(loosePath), this.router.http.add(method, loosePath, handler);
      }
      let encoded = encodePath(path, { dynamic: !0 });
      if (path !== encoded)
        this.router.http.add(method, encoded, handler), addResponsePath(encoded);
    }
  }
  setHeaders;
  headers(header) {
    if (!header)
      return this;
    if (!this.setHeaders)
      this.setHeaders = {};
    return this.setHeaders = mergeDeep(this.setHeaders, header), this;
  }
  onStart(handler) {
    return this.on("start", handler), this;
  }
  onRequest(handler) {
    return this.on("request", handler), this;
  }
  onParse(options, handler) {
    if (!handler) {
      if (typeof options === "string")
        return this.on("parse", this["~parser"][options]);
      return this.on("parse", options);
    }
    return this.on(options, "parse", handler);
  }
  parser(name, parser) {
    return this["~parser"][name] = parser, this;
  }
  onTransform(options, handler) {
    if (!handler)
      return this.on("transform", options);
    return this.on(options, "transform", handler);
  }
  resolve(optionsOrResolve, resolve) {
    if (!resolve)
      resolve = optionsOrResolve, optionsOrResolve = { as: "local" };
    let hook = { subType: "resolve", fn: resolve };
    return this.onBeforeHandle(optionsOrResolve, hook);
  }
  mapResolve(optionsOrResolve, mapper) {
    if (!mapper)
      mapper = optionsOrResolve, optionsOrResolve = { as: "local" };
    let hook = { subType: "mapResolve", fn: mapper };
    return this.onBeforeHandle(optionsOrResolve, hook);
  }
  onBeforeHandle(options, handler) {
    if (!handler)
      return this.on("beforeHandle", options);
    return this.on(options, "beforeHandle", handler);
  }
  onAfterHandle(options, handler) {
    if (!handler)
      return this.on("afterHandle", options);
    return this.on(options, "afterHandle", handler);
  }
  mapResponse(options, handler) {
    if (!handler)
      return this.on("mapResponse", options);
    return this.on(options, "mapResponse", handler);
  }
  onAfterResponse(options, handler) {
    if (!handler)
      return this.on("afterResponse", options);
    return this.on(options, "afterResponse", handler);
  }
  trace(options, handler) {
    if (!handler)
      handler = options, options = { as: "local" };
    if (!Array.isArray(handler))
      handler = [handler];
    for (let fn of handler)
      this.on(options, "trace", createTracer(fn));
    return this;
  }
  error(name, error) {
    switch (typeof name) {
      case "string":
        return error.prototype[ERROR_CODE] = name, this.definitions.error[name] = error, this;
      case "function":
        return this.definitions.error = name(this.definitions.error), this;
    }
    for (let [code, error2] of Object.entries(name))
      error2.prototype[ERROR_CODE] = code, this.definitions.error[code] = error2;
    return this;
  }
  onError(options, handler) {
    if (!handler)
      return this.on("error", options);
    return this.on(options, "error", handler);
  }
  onStop(handler) {
    return this.on("stop", handler), this;
  }
  on(optionsOrType, typeOrHandlers, handlers) {
    let type;
    switch (typeof optionsOrType) {
      case "string":
        type = optionsOrType, handlers = typeOrHandlers;
        break;
      case "object":
        if (type = typeOrHandlers, !Array.isArray(typeOrHandlers) && typeof typeOrHandlers === "object")
          handlers = typeOrHandlers;
        break;
    }
    if (Array.isArray(handlers))
      handlers = fnToContainer(handlers);
    else if (typeof handlers === "function")
      handlers = [{ fn: handlers }];
    else
      handlers = [handlers];
    let handles = handlers;
    for (let handle of handles)
      if (handle.scope = typeof optionsOrType === "string" ? "local" : optionsOrType?.as ?? "local", type === "resolve" || type === "derive")
        handle.subType = type;
    if (type !== "trace")
      this.inference = sucrose({ [type]: handles.map((x) => x.fn) }, this.inference, this.config.sucrose);
    for (let handle of handles) {
      let fn = asHookType(handle, "global", { skipIfHasType: !0 });
      switch (type) {
        case "start":
          this.event.start ??= [], this.event.start.push(fn);
          break;
        case "request":
          this.event.request ??= [], this.event.request.push(fn);
          break;
        case "parse":
          this.event.parse ??= [], this.event.parse.push(fn);
          break;
        case "transform":
          this.event.transform ??= [], this.event.transform.push(fn);
          break;
        case "derive":
          this.event.transform ??= [], this.event.transform.push(fnToContainer(fn, "derive"));
          break;
        case "beforeHandle":
          this.event.beforeHandle ??= [], this.event.beforeHandle.push(fn);
          break;
        case "resolve":
          this.event.beforeHandle ??= [], this.event.beforeHandle.push(fnToContainer(fn, "resolve"));
          break;
        case "afterHandle":
          this.event.afterHandle ??= [], this.event.afterHandle.push(fn);
          break;
        case "mapResponse":
          this.event.mapResponse ??= [], this.event.mapResponse.push(fn);
          break;
        case "afterResponse":
          this.event.afterResponse ??= [], this.event.afterResponse.push(fn);
          break;
        case "trace":
          this.event.trace ??= [], this.event.trace.push(fn);
          break;
        case "error":
          this.event.error ??= [], this.event.error.push(fn);
          break;
        case "stop":
          this.event.stop ??= [], this.event.stop.push(fn);
          break;
      }
    }
    return this;
  }
  as(type) {
    if (promoteEvent(this.event.parse, type), promoteEvent(this.event.transform, type), promoteEvent(this.event.beforeHandle, type), promoteEvent(this.event.afterHandle, type), promoteEvent(this.event.mapResponse, type), promoteEvent(this.event.afterResponse, type), promoteEvent(this.event.trace, type), promoteEvent(this.event.error, type), type === "scoped") {
      if (this.validator.scoped = mergeSchemaValidator(this.validator.scoped, this.validator.local), this.validator.local = null, this.standaloneValidator.local !== null)
        this.standaloneValidator.scoped ||= [], this.standaloneValidator.scoped.push(...this.standaloneValidator.local), this.standaloneValidator.local = null;
    } else if (type === "global") {
      if (this.validator.global = mergeSchemaValidator(this.validator.global, mergeSchemaValidator(this.validator.scoped, this.validator.local)), this.validator.scoped = null, this.validator.local = null, this.standaloneValidator.local !== null)
        this.standaloneValidator.scoped ||= [], this.standaloneValidator.scoped.push(...this.standaloneValidator.local), this.standaloneValidator.local = null;
      if (this.standaloneValidator.scoped !== null)
        this.standaloneValidator.global ||= [], this.standaloneValidator.global.push(...this.standaloneValidator.scoped), this.standaloneValidator.scoped = null;
    }
    return this;
  }
  group(prefix, schemaOrRun, run) {
    let instance = new Elysia({ ...this.config, prefix: "" });
    instance.singleton = { ...this.singleton }, instance.definitions = { ...this.definitions }, instance.getServer = () => this.getServer(), instance.inference = cloneInference(this.inference), instance.extender = { ...this.extender }, instance["~parser"] = this["~parser"], instance.standaloneValidator = { local: [...this.standaloneValidator.local ?? []], scoped: [...this.standaloneValidator.scoped ?? []], global: [...this.standaloneValidator.global ?? []] };
    let isSchema = typeof schemaOrRun === "object", sandbox = (isSchema ? run : schemaOrRun)(instance);
    if (this.singleton = mergeDeep(this.singleton, instance.singleton), this.definitions = mergeDeep(this.definitions, instance.definitions), sandbox.event.request?.length)
      this.event.request = [...this.event.request || [], ...sandbox.event.request || []];
    if (sandbox.event.mapResponse?.length)
      this.event.mapResponse = [...this.event.mapResponse || [], ...sandbox.event.mapResponse || []];
    return this.model(sandbox.definitions.type), Object.values(instance.router.history).forEach(({ method, path, handler, hooks }) => {
      if (path = (isSchema ? "" : this.config.prefix ?? "") + prefix + path, isSchema) {
        let { body, headers, query, params, cookie, response, ...hook } = schemaOrRun, localHook = hooks, hasStandaloneSchema = body || headers || query || params || cookie || response;
        this.add(method, path, handler, mergeHook(hook, { ...localHook || {}, error: !localHook.error ? sandbox.event.error : Array.isArray(localHook.error) ? [...localHook.error ?? [], ...sandbox.event.error ?? []] : [localHook.error, ...sandbox.event.error ?? []], standaloneValidator: !hasStandaloneSchema ? localHook.standaloneValidator : [...localHook.standaloneValidator ?? [], { body, headers, query, params, cookie, response }] }), void 0);
      } else
        this.add(method, path, handler, mergeHook(hooks, { error: sandbox.event.error }), { skipPrefix: !0 });
    }), this;
  }
  guard(hook, run) {
    if (!run) {
      if (typeof hook === "object") {
        if (this.applyMacro(hook), hook.detail)
          if (this.config.detail)
            this.config.detail = mergeDeep(Object.assign({}, this.config.detail), hook.detail);
          else
            this.config.detail = hook.detail;
        if (hook.tags)
          if (!this.config.detail)
            this.config.detail = { tags: hook.tags };
          else
            this.config.detail.tags = hook.tags;
        let type = hook.as ?? "local";
        if (hook.schema === "standalone") {
          if (!this.standaloneValidator[type])
            this.standaloneValidator[type] = [];
          let response = !hook?.response ? void 0 : typeof hook.response === "string" || (Kind in hook.response) || ("~standard" in hook.response) ? { 200: hook.response } : hook?.response;
          this.standaloneValidator[type].push({ body: hook.body, headers: hook.headers, params: hook.params, query: hook.query, response, cookie: hook.cookie });
        } else
          this.validator[type] = { body: hook.body ?? this.validator[type]?.body, headers: hook.headers ?? this.validator[type]?.headers, params: hook.params ?? this.validator[type]?.params, query: hook.query ?? this.validator[type]?.query, response: hook.response ?? this.validator[type]?.response, cookie: hook.cookie ?? this.validator[type]?.cookie };
        if (hook.parse)
          this.on({ as: type }, "parse", hook.parse);
        if (hook.transform)
          this.on({ as: type }, "transform", hook.transform);
        if (hook.derive)
          this.on({ as: type }, "derive", hook.derive);
        if (hook.beforeHandle)
          this.on({ as: type }, "beforeHandle", hook.beforeHandle);
        if (hook.resolve)
          this.on({ as: type }, "resolve", hook.resolve);
        if (hook.afterHandle)
          this.on({ as: type }, "afterHandle", hook.afterHandle);
        if (hook.mapResponse)
          this.on({ as: type }, "mapResponse", hook.mapResponse);
        if (hook.afterResponse)
          this.on({ as: type }, "afterResponse", hook.afterResponse);
        if (hook.error)
          this.on({ as: type }, "error", hook.error);
        return this;
      }
      return this.guard({}, hook);
    }
    let instance = new Elysia({ ...this.config, prefix: "" });
    instance.singleton = { ...this.singleton }, instance.definitions = { ...this.definitions }, instance.inference = cloneInference(this.inference), instance.extender = { ...this.extender }, instance.getServer = () => this.getServer();
    let sandbox = run(instance);
    if (this.singleton = mergeDeep(this.singleton, instance.singleton), this.definitions = mergeDeep(this.definitions, instance.definitions), sandbox.getServer = () => this.server, sandbox.event.request?.length)
      this.event.request = [...this.event.request || [], ...sandbox.event.request || []];
    if (sandbox.event.mapResponse?.length)
      this.event.mapResponse = [...this.event.mapResponse || [], ...sandbox.event.mapResponse || []];
    return this.model(sandbox.definitions.type), Object.values(instance.router.history).forEach(({ method, path, handler, hooks: localHook }) => {
      let { body, headers, query, params, cookie, response, ...guardHook } = hook, hasStandaloneSchema = body || headers || query || params || cookie || response;
      this.add(method, path, handler, mergeHook(guardHook, { ...localHook || {}, error: !localHook.error ? sandbox.event.error : Array.isArray(localHook.error) ? [...localHook.error ?? [], ...sandbox.event.error ?? []] : [localHook.error, ...sandbox.event.error ?? []], standaloneValidator: !hasStandaloneSchema ? localHook.standaloneValidator : [...localHook.standaloneValidator ?? [], { body, headers, query, params, cookie, response }] }));
    }), this;
  }
  use(plugin) {
    if (!plugin)
      return this;
    if (Array.isArray(plugin)) {
      let app = this;
      for (let p of plugin)
        app = app.use(p);
      return app;
    }
    if (plugin instanceof Promise)
      return this.promisedModules.add(plugin.then((plugin2) => {
        if (typeof plugin2 === "function")
          return plugin2(this);
        if (plugin2 instanceof Elysia)
          return this._use(plugin2).compile();
        if (plugin2.constructor?.name === "Elysia")
          return this._use(plugin2).compile();
        if (typeof plugin2.default === "function")
          return plugin2.default(this);
        if (plugin2.default instanceof Elysia)
          return this._use(plugin2.default);
        if (plugin2.constructor?.name === "Elysia")
          return this._use(plugin2.default);
        if (plugin2.constructor?.name === "_Elysia")
          return this._use(plugin2.default);
        try {
          return this._use(plugin2.default);
        } catch (error) {
          throw console.error('Invalid plugin type. Expected Elysia instance, function, or module with "default" as Elysia instance or function that returns Elysia instance.'), error;
        }
      }).then((v) => {
        if (v && typeof v.compile === "function")
          v.compile();
        return v;
      })), this;
    return this._use(plugin);
  }
  propagatePromiseModules(plugin) {
    if (plugin.promisedModules.size <= 0)
      return this;
    for (let promise of plugin.promisedModules.promises)
      this.promisedModules.add(promise.then((v) => {
        if (!v)
          return;
        let t2 = this._use(v);
        if (t2 instanceof Promise)
          return t2.then((v2) => {
            if (v2)
              v2.compile();
            else
              v.compile();
          });
        return v.compile();
      }));
    return this;
  }
  _use(plugin) {
    if (typeof plugin === "function") {
      let instance = plugin(this);
      if (instance instanceof Promise)
        return this.promisedModules.add(instance.then((plugin2) => {
          if (plugin2 instanceof Elysia) {
            plugin2.getServer = () => this.getServer(), plugin2.getGlobalRoutes = () => this.getGlobalRoutes(), plugin2.getGlobalDefinitions = () => this.getGlobalDefinitions(), plugin2.model(this.definitions.type), plugin2.error(this.definitions.error);
            for (let { method, path, handler, hooks } of Object.values(plugin2.router.history))
              this.add(method, path, handler, hooks, void 0);
            if (plugin2 === this)
              return;
            return this.propagatePromiseModules(plugin2), plugin2;
          }
          if (typeof plugin2 === "function")
            return plugin2(this);
          if (typeof plugin2.default === "function")
            return plugin2.default(this);
          return this._use(plugin2);
        }).then((v) => {
          if (v && typeof v.compile === "function")
            v.compile();
          return v;
        })), this;
      return instance;
    }
    this.propagatePromiseModules(plugin);
    let name = plugin.config.name, seed = plugin.config.seed;
    if (plugin.getParent = () => this, plugin.getServer = () => this.getServer(), plugin.getGlobalRoutes = () => this.getGlobalRoutes(), plugin.getGlobalDefinitions = () => this.getGlobalDefinitions(), plugin.standaloneValidator?.scoped)
      if (this.standaloneValidator.local)
        this.standaloneValidator.local = this.standaloneValidator.local.concat(plugin.standaloneValidator.scoped);
      else
        this.standaloneValidator.local = plugin.standaloneValidator.scoped;
    if (plugin.standaloneValidator?.global)
      if (this.standaloneValidator.global)
        this.standaloneValidator.global = this.standaloneValidator.global.concat(plugin.standaloneValidator.global);
      else
        this.standaloneValidator.global = plugin.standaloneValidator.global;
    if (isNotEmpty(plugin["~parser"]))
      this["~parser"] = { ...plugin["~parser"], ...this["~parser"] };
    if (plugin.setHeaders)
      this.headers(plugin.setHeaders);
    if (name) {
      if (!(name in this.dependencies))
        this.dependencies[name] = [];
      let current = seed !== void 0 ? checksum(name + JSON.stringify(seed)) : 0;
      if (!this.dependencies[name].some(({ checksum: checksum2 }) => current === checksum2))
        this.extender.macro = { ...this.extender.macro, ...plugin.extender.macro }, this.extender.higherOrderFunctions = this.extender.higherOrderFunctions.concat(plugin.extender.higherOrderFunctions);
    } else {
      if (isNotEmpty(plugin.extender.macro))
        this.extender.macro = { ...this.extender.macro, ...plugin.extender.macro };
      if (plugin.extender.higherOrderFunctions.length)
        this.extender.higherOrderFunctions = this.extender.higherOrderFunctions.concat(plugin.extender.higherOrderFunctions);
    }
    if (plugin.extender.higherOrderFunctions.length) {
      deduplicateChecksum(this.extender.higherOrderFunctions);
      let hofHashes = [];
      for (let i = 0;i < this.extender.higherOrderFunctions.length; i++) {
        let hof = this.extender.higherOrderFunctions[i];
        if (hof.checksum) {
          if (hofHashes.includes(hof.checksum))
            this.extender.higherOrderFunctions.splice(i, 1), i--;
          hofHashes.push(hof.checksum);
        }
      }
      hofHashes.length = 0;
    }
    if (this.inference = mergeInference(this.inference, plugin.inference), isNotEmpty(plugin.singleton.decorator))
      this.decorate(plugin.singleton.decorator);
    if (isNotEmpty(plugin.singleton.store))
      this.state(plugin.singleton.store);
    if (isNotEmpty(plugin.definitions.type))
      this.model(plugin.definitions.type);
    if (isNotEmpty(plugin.definitions.error))
      this.error(plugin.definitions.error);
    if (isNotEmpty(plugin.extender.macro))
      this.extender.macro = { ...this.extender.macro, ...plugin.extender.macro };
    for (let { method, path, handler, hooks } of Object.values(plugin.router.history))
      this.add(method, path, handler, hooks);
    if (name) {
      if (!(name in this.dependencies))
        this.dependencies[name] = [];
      let current = seed !== void 0 ? checksum(name + JSON.stringify(seed)) : 0;
      if (this.dependencies[name].some(({ checksum: checksum2 }) => current === checksum2))
        return this;
      if (this.dependencies[name].push(this.config?.analytic ? { name: plugin.config.name, seed: plugin.config.seed, checksum: current, dependencies: plugin.dependencies, stack: plugin.telemetry?.stack, routes: plugin.router.history, decorators: plugin.singleton, store: plugin.singleton.store, error: plugin.definitions.error, derive: plugin.event.transform?.filter((x) => x?.subType === "derive").map((x) => ({ fn: x.toString(), stack: Error().stack ?? "" })), resolve: plugin.event.transform?.filter((x) => x?.subType === "resolve").map((x) => ({ fn: x.toString(), stack: Error().stack ?? "" })) } : { name: plugin.config.name, seed: plugin.config.seed, checksum: current, dependencies: plugin.dependencies }), isNotEmpty(plugin.event))
        this.event = mergeLifeCycle(this.event, filterGlobalHook(plugin.event), current);
    } else if (isNotEmpty(plugin.event))
      this.event = mergeLifeCycle(this.event, filterGlobalHook(plugin.event));
    if (plugin.validator.global)
      this.validator.global = mergeHook(this.validator.global, { ...plugin.validator.global });
    if (plugin.validator.scoped)
      this.validator.local = mergeHook(this.validator.local, { ...plugin.validator.scoped });
    return this;
  }
  macro(macroOrName, macro) {
    if (typeof macroOrName === "string" && !macro)
      throw Error("Macro function is required");
    if (typeof macroOrName === "string")
      this.extender.macro[macroOrName] = macro;
    else
      this.extender.macro = { ...this.extender.macro, ...macroOrName };
    return this;
  }
  applyMacro(localHook, appliable = localHook, { iteration = 0, applied = {} } = {}) {
    if (iteration >= 16)
      return;
    let macro = this.extender.macro;
    for (let [key, value] of Object.entries(appliable)) {
      if (key in macro === !1)
        continue;
      let macroHook = typeof macro[key] === "function" ? macro[key](value) : macro[key];
      if (!macroHook || typeof macro[key] === "object" && value === !1)
        return;
      let seed = checksum(key + JSON.stringify(macroHook.seed ?? value));
      if (seed in applied)
        continue;
      applied[seed] = !0;
      for (let [k2, value2] of Object.entries(macroHook)) {
        if (k2 === "seed")
          continue;
        if (k2 in emptySchema) {
          insertStandaloneValidator(localHook, k2, value2), delete localHook[key];
          continue;
        }
        if (k2 === "introspect") {
          value2?.(localHook), delete localHook[key];
          continue;
        }
        if (k2 === "detail") {
          if (!localHook.detail)
            localHook.detail = {};
          localHook.detail = mergeDeep(localHook.detail, value2, { mergeArray: !0 }), delete localHook[key];
          continue;
        }
        if (k2 in macro) {
          this.applyMacro(localHook, { [k2]: value2 }, { applied, iteration: iteration + 1 }), delete localHook[key];
          continue;
        }
        if ((k2 === "derive" || k2 === "resolve") && typeof value2 === "function")
          value2 = { fn: value2, subType: k2 };
        switch (typeof localHook[k2]) {
          case "function":
            localHook[k2] = [localHook[k2], value2];
            break;
          case "object":
            if (Array.isArray(localHook[k2]))
              localHook[k2].push(value2);
            else
              localHook[k2] = [localHook[k2], value2];
            break;
          case "undefined":
            localHook[k2] = value2;
            break;
        }
        delete localHook[key];
      }
    }
  }
  mount(path, handleOrConfig, config) {
    if (path instanceof Elysia || typeof path === "function" || path.length === 0 || path === "/") {
      let run = typeof path === "function" ? path : path instanceof Elysia ? path.compile().fetch : handleOrConfig instanceof Elysia ? handleOrConfig.compile().fetch : typeof handleOrConfig === "function" ? handleOrConfig : (() => {
        throw Error("Invalid handler");
      })(), handler2 = ({ request, path: path2 }) => run(new Request(replaceUrlPath(request.url, path2), { method: request.method, headers: request.headers, signal: request.signal, credentials: request.credentials, referrerPolicy: request.referrerPolicy, duplex: request.duplex, redirect: request.redirect, mode: request.mode, keepalive: request.keepalive, integrity: request.integrity, body: request.body }));
      return this.route("ALL", "/*", handler2, { parse: "none", ...config, detail: { ...config?.detail, hide: !0 }, config: { mount: run } }), this;
    }
    let handle = handleOrConfig instanceof Elysia ? handleOrConfig.compile().fetch : typeof handleOrConfig === "function" ? handleOrConfig : (() => {
      throw Error("Invalid handler");
    })(), length = path.length - (path.endsWith("*") ? 1 : 0), handler = ({ request, path: path2 }) => handle(new Request(replaceUrlPath(request.url, path2.slice(length) || "/"), { method: request.method, headers: request.headers, signal: request.signal, credentials: request.credentials, referrerPolicy: request.referrerPolicy, duplex: request.duplex, redirect: request.redirect, mode: request.mode, keepalive: request.keepalive, integrity: request.integrity, body: request.body }));
    return this.route("ALL", path, handler, { parse: "none", ...config, detail: { ...config?.detail, hide: !0 }, config: { mount: handle } }), this.route("ALL", path + (path.endsWith("/") ? "*" : "/*"), handler, { parse: "none", ...config, detail: { ...config?.detail, hide: !0 }, config: { mount: handle } }), this;
  }
  get(path, handler, hook) {
    return this.add("GET", path, handler, hook), this;
  }
  post(path, handler, hook) {
    return this.add("POST", path, handler, hook), this;
  }
  put(path, handler, hook) {
    return this.add("PUT", path, handler, hook), this;
  }
  patch(path, handler, hook) {
    return this.add("PATCH", path, handler, hook), this;
  }
  delete(path, handler, hook) {
    return this.add("DELETE", path, handler, hook), this;
  }
  options(path, handler, hook) {
    return this.add("OPTIONS", path, handler, hook), this;
  }
  all(path, handler, hook) {
    return this.add("ALL", path, handler, hook), this;
  }
  head(path, handler, hook) {
    return this.add("HEAD", path, handler, hook), this;
  }
  connect(path, handler, hook) {
    return this.add("CONNECT", path, handler, hook), this;
  }
  route(method, path, handler, hook) {
    return this.add(method.toUpperCase(), path, handler, hook, hook?.config), this;
  }
  ws(path, options) {
    if (this["~adapter"].ws)
      this["~adapter"].ws(this, path, options);
    else
      console.warn("Current adapter doesn't support WebSocket");
    return this;
  }
  state(options, name, value) {
    if (name === void 0)
      value = options, options = { as: "append" }, name = "";
    else if (value === void 0) {
      if (typeof options === "string")
        value = name, name = options, options = { as: "append" };
      else if (typeof options === "object")
        value = name, name = "";
    }
    let { as } = options;
    if (typeof name !== "string")
      return this;
    switch (typeof value) {
      case "object":
        if (!value || !isNotEmpty(value))
          return this;
        if (name) {
          if (name in this.singleton.store)
            this.singleton.store[name] = mergeDeep(this.singleton.store[name], value, { override: as === "override" });
          else
            this.singleton.store[name] = value;
          return this;
        }
        if (value === null)
          return this;
        return this.singleton.store = mergeDeep(this.singleton.store, value, { override: as === "override" }), this;
      case "function":
        if (name) {
          if (as === "override" || !(name in this.singleton.store))
            this.singleton.store[name] = value;
        } else
          this.singleton.store = value(this.singleton.store);
        return this;
      default:
        if (as === "override" || !(name in this.singleton.store))
          this.singleton.store[name] = value;
        return this;
    }
  }
  decorate(options, name, value) {
    if (name === void 0)
      value = options, options = { as: "append" }, name = "";
    else if (value === void 0) {
      if (typeof options === "string")
        value = name, name = options, options = { as: "append" };
      else if (typeof options === "object")
        value = name, name = "";
    }
    let { as } = options;
    if (typeof name !== "string")
      return this;
    switch (typeof value) {
      case "object":
        if (name) {
          if (name in this.singleton.decorator)
            this.singleton.decorator[name] = mergeDeep(this.singleton.decorator[name], value, { override: as === "override" });
          else
            this.singleton.decorator[name] = value;
          return this;
        }
        if (value === null)
          return this;
        return this.singleton.decorator = mergeDeep(this.singleton.decorator, value, { override: as === "override" }), this;
      case "function":
        if (name) {
          if (as === "override" || !(name in this.singleton.decorator))
            this.singleton.decorator[name] = value;
        } else
          this.singleton.decorator = value(this.singleton.decorator);
        return this;
      default:
        if (as === "override" || !(name in this.singleton.decorator))
          this.singleton.decorator[name] = value;
        return this;
    }
  }
  derive(optionsOrTransform, transform) {
    if (!transform)
      transform = optionsOrTransform, optionsOrTransform = { as: "local" };
    let hook = { subType: "derive", fn: transform };
    return this.onTransform(optionsOrTransform, hook);
  }
  model(name, model) {
    let onlyTypebox = (a) => {
      let res = {};
      for (let key in a)
        if (!("~standard" in a[key]))
          res[key] = a[key];
      return res;
    };
    switch (typeof name) {
      case "object":
        let parsedTypebox = {}, kvs = Object.entries(name);
        if (!kvs.length)
          return this;
        for (let [key, value] of kvs) {
          if (key in this.definitions.type)
            continue;
          if ("~standard" in value)
            this.definitions.type[key] = value;
          else
            parsedTypebox[key] = this.definitions.type[key] = value, parsedTypebox[key].$id ??= `#/components/schemas/${key}`;
        }
        return this.definitions.typebox = t.Module({ ...this.definitions.typebox.$defs, ...parsedTypebox }), this;
      case "function":
        let result = name(this.definitions.type);
        return this.definitions.type = result, this.definitions.typebox = t.Module(onlyTypebox(result)), this;
      case "string":
        if (!model)
          break;
        if (this.definitions.type[name] = model, "~standard" in model)
          return this;
        let newModel = { ...model, id: model.$id ?? `#/components/schemas/${name}` };
        return this.definitions.typebox = t.Module({ ...this.definitions.typebox.$defs, ...newModel }), this;
    }
    if (!model)
      return this;
    if (this.definitions.type[name] = model, "~standard" in model)
      return this;
    return this.definitions.typebox = t.Module({ ...this.definitions.typebox.$defs, [name]: model }), this;
  }
  Ref(key) {
    return t.Ref(key);
  }
  mapDerive(optionsOrDerive, mapper) {
    if (!mapper)
      mapper = optionsOrDerive, optionsOrDerive = { as: "local" };
    let hook = { subType: "mapDerive", fn: mapper };
    return this.onTransform(optionsOrDerive, hook);
  }
  affix(base, type, word) {
    if (word === "")
      return this;
    let delimieter = ["_", "-", " "], capitalize = (word2) => word2[0].toUpperCase() + word2.slice(1), joinKey = base === "prefix" ? (prefix, word2) => delimieter.includes(prefix.at(-1) ?? "") ? prefix + word2 : prefix + capitalize(word2) : delimieter.includes(word.at(-1) ?? "") ? (suffix, word2) => word2 + suffix : (suffix, word2) => word2 + capitalize(suffix), remap = (type2) => {
      let store = {};
      switch (type2) {
        case "decorator":
          for (let key in this.singleton.decorator)
            store[joinKey(word, key)] = this.singleton.decorator[key];
          this.singleton.decorator = store;
          break;
        case "state":
          for (let key in this.singleton.store)
            store[joinKey(word, key)] = this.singleton.store[key];
          this.singleton.store = store;
          break;
        case "model":
          for (let key in this.definitions.type)
            store[joinKey(word, key)] = this.definitions.type[key];
          this.definitions.type = store;
          break;
        case "error":
          for (let key in this.definitions.error)
            store[joinKey(word, key)] = this.definitions.error[key];
          this.definitions.error = store;
          break;
      }
    }, types = Array.isArray(type) ? type : [type];
    for (let type2 of types.some((x) => x === "all") ? ["decorator", "state", "model", "error"] : types)
      remap(type2);
    return this;
  }
  prefix(type, word) {
    return this.affix("prefix", type, word);
  }
  suffix(type, word) {
    return this.affix("suffix", type, word);
  }
  compile() {
    if (this["~adapter"].beforeCompile?.(this), this["~adapter"].isWebStandard) {
      if (this.fetch = this.config.aot ? composeGeneralHandler(this) : createDynamicHandler(this), typeof this.server?.reload === "function")
        this.server.reload({ ...this.server || {}, fetch: this.fetch });
      return this;
    }
    if (typeof this.server?.reload === "function")
      this.server.reload(this.server || {});
    return this._handle = composeGeneralHandler(this), this;
  }
  handle = async (request) => this.fetch(request);
  fetch = (request) => (this.fetch = this.config.aot ? composeGeneralHandler(this) : createDynamicHandler(this))(request);
  handleError = async (context, error) => (this.handleError = this.config.aot ? composeErrorHandler(this) : createDynamicErrorHandler(this))(context, error);
  listen = (options, callback) => (this["~adapter"].listen(this)(options, callback), this);
  stop = async (closeActiveConnections) => (await this["~adapter"].stop?.(this, closeActiveConnections), this);
  [Symbol.dispose] = () => {
    if (this.server)
      this.stop();
  };
  get modules() {
    return this.promisedModules;
  }
}

// src/index.ts
import { readFileSync } from "fs";
import { join as join2 } from "path";

// src/database/local.ts
import { join } from "path";
var dataDir = process.env.MCPDICT_DATA_DIR || "/data";
function localDatabase(name) {
  return join(dataDir, name);
}

// src/services/personalSearch.ts
var personalSearch = !1;
function enablePersonalSearch() {
  personalSearch = !0;
}
function perSnapshot(create) {
  let saved = /* @__PURE__ */ new WeakMap;
  return (db) => {
    let { version, changes } = db.query("SELECT data_version AS version,total_changes() AS changes FROM pragma_data_version").get(), hit = saved.get(db);
    if (hit && hit.version === version && hit.changes === changes)
      return hit.value;
    let value = create(db);
    if (!db.inTransaction)
      saved.set(db, { version, changes, value });
    return value;
  };
}

// src/database/index.ts
import { Database } from "bun:sqlite";
var dbClient = new Database(localDatabase("mcpdict.db"), {
  readonly: !0
});

// src/utils/constant.ts
var HanZi = "\u6F22\u5B57", YiTiZi = "\u7570\u9AD4\u5B57", YuYan = "\u8A9E\u8A00", JianCheng = "\u7C21\u7A31", ZiZu = "\u5B57\u7D44", ZhuShi = "\u8A3B\u91CB", DuYin = "\u8B80\u97F3";
var WeiHuRen = "\u7DAD\u8B77\u4EBA";
var ZiShu = "\u5B57\u6578", WuZhengZiShu = "\u25A1\u6578", YinJieShu = "\u97F3\u7BC0\u6578", BuDaiDiaoYinJieShu = "\u4E0D\u5E36\u8ABF\u97F3\u7BC0\u6578", CanKaoWenXian = "\u53C3\u8003\u6587\u737B", BuChongYueDu = "\u88DC\u5145\u95B2\u8B80", YinXiShuoMing = "\u97F3\u7CFB\u8AAA\u660E", JingWeiDu = "\u7D93\u7DEF\u5EA6", DiTuJiErFenQv = "\u5730\u5716\u96C6\u4E8C\u5206\u5340", DiTuJiErYanSe = "\u5730\u5716\u96C6\u4E8C\u984F\u8272", DiTuJiErPaiXv = "\u5730\u5716\u96C6\u4E8C\u6392\u5E8F", YinDianFenQv = "\u97F3\u5178\u5206\u5340", YinDianYanSe = "\u97F3\u5178\u984F\u8272", YinDianPaiXv = "\u97F3\u5178\u6392\u5E8F";
var ShengDiao = "\u8072\u8ABF", Sheng = "\u7701", Shi = "\u5E02", Xian = "\u7E23", Zhen = "\u93AE", Cun = "\u6751", ZiRanCun = "\u81EA\u7136\u6751";

// src/services/dialect.ts
function coordinateSystem(rows) {
  if (dbClient.query("SELECT 1 FROM sqlite_master WHERE name='site_coordinates'").get())
    return dbClient.query("SELECT system FROM site_coordinates").get().system;
  let legacy = /* @__PURE__ */ new Map([
    ["\u5317\u4EAC", "116.401314,39.892769"],
    ["\u4E0A\u6D77", "121.480236,31.236297"],
    ["\u5EE3\u5DDE", "113.253319,23.144375"]
  ]);
  return rows.some((row) => legacy.has(row[JianCheng]) && legacy.get(row[JianCheng]) === row[JingWeiDu]) ? "BD09" : "WGS84";
}
var queryDialectInfos = () => {
  let rows = dbClient.prepare("SELECT * FROM info").all(), system = coordinateSystem(rows), dialectInfos = rows.filter((dialectInfoItem) => dialectInfoItem[YinDianYanSe]).map((item) => ({ ...item, coordinateSystem: system })), dialectNames = dialectInfos.map((dialectInfoItem) => dialectInfoItem[JianCheng]), dialectNamesSet = new Set(dialectNames), dialectInfosMap = new Map(dialectInfos.map((di) => [di[JianCheng], di]));
  return {
    dialectInfos,
    dialectNames,
    dialectNamesSet,
    dialectInfosMap
  };
};

// src/routes/dialect.ts
var dialectRoutes = new Elysia().group("/dialect", (app) => app.get("/", ({ store }) => (store?.dialectInfos ?? []).map((item) => {
  let element = {
    [YuYan]: item[YuYan],
    [JianCheng]: item[JianCheng],
    [JingWeiDu]: item[JingWeiDu],
    [DiTuJiErFenQv]: item[DiTuJiErFenQv],
    [DiTuJiErYanSe]: item[DiTuJiErYanSe],
    [DiTuJiErPaiXv]: item[DiTuJiErPaiXv],
    [YinDianFenQv]: item[YinDianFenQv],
    [YinDianYanSe]: item[YinDianYanSe],
    [YinDianPaiXv]: item[YinDianPaiXv],
    [ShengDiao]: JSON.parse(item[ShengDiao]),
    [Sheng]: item[Sheng],
    [Shi]: item[Shi],
    [Xian]: item[Xian],
    [Zhen]: item[Zhen],
    [Cun]: item[Cun],
    [ZiRanCun]: item[ZiRanCun],
    [ZiShu]: item[ZiShu],
    [WuZhengZiShu]: item[WuZhengZiShu],
    [YinJieShu]: item[YinJieShu],
    [BuDaiDiaoYinJieShu]: item[BuDaiDiaoYinJieShu],
    [WeiHuRen]: item[WeiHuRen],
    [CanKaoWenXian]: item[CanKaoWenXian],
    [BuChongYueDu]: item[BuChongYueDu],
    [YinXiShuoMing]: item[YinXiShuoMing],
    coordinateSystem: item.coordinateSystem
  };
  return Object.values(element);
})).get("/item", ({ store, query }) => (store?.dialectInfos ?? []).find((item) => item[JianCheng] === query.name)));

// src/services/searchExecutor.ts
function createQueue(warm) {
  let serial = 0, worker, pending = /* @__PURE__ */ new Map;
  function start() {
    if (worker)
      return worker;
    let file = import.meta.path.endsWith(".ts") ? "../search-worker.ts" : "./search-worker.js", instance = new Worker(new URL(file, import.meta.url).href, {
      smol: !0
    });
    worker = instance, instance.onmessage = ({ data: { id, bytes, error } }) => {
      let p = pending.get(id);
      if (pending.delete(id), error)
        p?.reject(Error(error));
      else
        p?.resolve(new Response(bytes, {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        }));
    };
    function stopped() {
      if (instance !== worker)
        return;
      worker = void 0;
      for (let p of pending.values())
        p.reject(Error("\u67E5\u8BE2\u670D\u52A1\u5DF2\u505C\u6B62\uFF0C\u8BF7\u91CD\u8BD5"));
      pending.clear(), instance.terminate();
    }
    if (instance.onerror = stopped, instance.addEventListener("close", stopped), warm)
      instance.postMessage({ preload: !0 });
    return instance;
  }
  function run(query) {
    let executor = start(), id = ++serial;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      try {
        executor.postMessage({ id, query });
      } catch (err) {
        pending.delete(id), reject(err);
      }
    });
  }
  return { start, run };
}
var full = createQueue(!0), small = createQueue(!1), initializeSearch = full.start;
function searchPage(query) {
  let list = query?.dialectList;
  return (Array.isArray(list) && list.length > 0 && list.length <= 8 && list.every((n) => typeof n === "string" && /[\p{L}\p{N}]/u.test(n)) ? small : full).run(query);
}

// ../../../mcpdict-backend/node_modules/@vearvip/hanzi-utils/src/utils/index.js
var unicodeHanziCodeList = [
  ["4E00", "9FA5"],
  ["9FA6", "9FFF"],
  ["3400", "4DBF"],
  ["20000", "2A6DF"],
  ["2A700", "2B73F"],
  ["2B740", "2B81F"],
  ["2B820", "2CEAF"],
  ["2CEB0", "2EBEF"],
  ["30000", "3134F"],
  ["31350", "323AF"],
  ["2EBF0", "2EE5F"],
  ["323B0", "3347F"],
  ["F900", "FAFF"],
  ["2F800", "2FA1F"],
  ["2F00", "2FD5"],
  ["2E80", "2EF3"],
  ["31C0", "31EF"],
  ["2FF0", "2FFF"],
  ["3105", "312F"],
  ["31A0", "31BF"],
  ["3007"]
], hanziPattern = unicodeHanziCodeList.map((range) => {
  if (range.length === 1)
    return `\\u{${range[0]}}`;
  else
    return `\\u{${range[0]}}-\\u{${range[1]}}`;
}).join("|"), hanziRegExp = new RegExp(`[${hanziPattern}]`, "gu");
// ../../../mcpdict-backend/node_modules/@vearvip/hanzi-utils/src/index.js
function splitUnicodeStringIgnoreSequence(str) {
  return [...new Intl.Segmenter().segment(str)].map((ele) => ele.segment);
}
function extractHanzi(text) {
  let uniqueChars = /* @__PURE__ */ new Set, matches = text.match(hanziRegExp);
  if (matches)
    matches.forEach((char) => uniqueChars.add(char));
  return Array.from(uniqueChars);
}
// ../../../mcpdict-backend/node_modules/tongwen-dict/dist/t2s-char.json
var t2s_char_default = {
  \u{3473}: "\u3447",
  \u{361a}: "\u360E",
  \u{396e}: "\u3918",
  \u{3a73}: "\u39D0",
  \u{43b1}: "\u43AC",
  \u{4661}: "\u464C",
  \u{477c}: "\u478D",
  \u{4947}: "\u4982",
  \u{499b}: "\u49B6",
  \u{499f}: "\u49B7",
  \u{4c77}: "\u4CA3",
  \u{4e1f}: "\u4E22",
  \u{4e26}: "\u5E76",
  \u{4e3c}: "\u4E95",
  \u{4e7e}: "\u5E72",
  \u{4e82}: "\u4E71",
  \u{4e99}: "\u4E98",
  \u{4e9e}: "\u4E9A",
  \u{4f15}: "\u592B",
  \u{4f47}: "\u4F2B",
  \u{4f48}: "\u5E03",
  \u{4f54}: "\u5360",
  \u{4f6a}: "\u5F8A",
  \u{4f75}: "\u5E76",
  \u{4f86}: "\u6765",
  \u{4f96}: "\u4ED1",
  \u{4f9a}: "\u5F87",
  \u{4fb6}: "\u4FA3",
  \u{4fb7}: "\u5C40",
  \u{4fc1}: "\u4FE3",
  \u{4fc2}: "\u7CFB",
  \u{4fe0}: "\u4FA0",
  \u{5000}: "\u4F25",
  \u{5006}: "\u4FE9",
  \u{5009}: "\u4ED3",
  \u{500b}: "\u4E2A",
  \u{5011}: "\u4EEC",
  \u{5016}: "\u5E78",
  \u{5023}: "\u4EFF",
  \u{502b}: "\u4F26",
  \u{5049}: "\u4F1F",
  \u{506a}: "\u903C",
  \u{5074}: "\u4FA7",
  \u{5075}: "\u4FA6",
  \u{507a}: "\u54B1",
  \u{507d}: "\u4F2A",
  \u{5091}: "\u6770",
  \u{5096}: "\u4F27",
  \u{5098}: "\u4F1E",
  \u{5099}: "\u5907",
  \u{509a}: "\u6548",
  \u{50a2}: "\u5BB6",
  \u{50ad}: "\u4F63",
  \u{50af}: "\u506C",
  \u{50b3}: "\u4F20",
  \u{50b4}: "\u4F1B",
  \u{50b5}: "\u503A",
  \u{50b7}: "\u4F24",
  \u{50be}: "\u503E",
  \u{50c2}: "\u507B",
  \u{50c5}: "\u4EC5",
  \u{50c9}: "\u4F65",
  \u{50ca}: "\u4ED9",
  \u{50d1}: "\u4FA8",
  \u{50d5}: "\u4EC6",
  \u{50de}: "\u4F2A",
  \u{50e3}: "\u50ED",
  \u{50e5}: "\u4FA5",
  \u{50e8}: "\u507E",
  \u{50f1}: "\u96C7",
  \u{50f9}: "\u4EF7",
  \u{5100}: "\u4EEA",
  \u{5102}: "\u4FAC",
  \u{5104}: "\u4EBF",
  \u{5105}: "\u5F53",
  \u{5108}: "\u4FA9",
  \u{5109}: "\u4FED",
  \u{5110}: "\u50A7",
  \u{5114}: "\u4FE6",
  \u{5115}: "\u4FAA",
  \u{5118}: "\u5C3D",
  \u{511f}: "\u507F",
  \u{512a}: "\u4F18",
  \u{5132}: "\u50A8",
  \u{5137}: "\u4FEA",
  \u{5138}: "\u7F57",
  \u{513a}: "\u50A9",
  \u{513b}: "\u50A5",
  \u{513c}: "\u4FE8",
  \u{5147}: "\u51F6",
  \u{514c}: "\u5151",
  \u{5152}: "\u513F",
  \u{5157}: "\u5156",
  \u{5167}: "\u5185",
  \u{5169}: "\u4E24",
  \u{518a}: "\u518C",
  \u{5191}: "\u80C4",
  \u{51aa}: "\u5E42",
  \u{51c5}: "\u6DB8",
  \u{51c8}: "\u51C0",
  \u{51cd}: "\u51BB",
  \u{51dc}: "\u51DB",
  \u{51f1}: "\u51EF",
  \u{5225}: "\u522B",
  \u{522a}: "\u5220",
  \u{5244}: "\u522D",
  \u{5247}: "\u5219",
  \u{5249}: "\u9509",
  \u{524b}: "\u514B",
  \u{524e}: "\u5239",
  \u{5257}: "\u522C",
  \u{525b}: "\u521A",
  \u{525d}: "\u5265",
  \u{526e}: "\u5250",
  \u{5274}: "\u5240",
  \u{5275}: "\u521B",
  \u{5277}: "\u94F2",
  \u{5283}: "\u5212",
  \u{5284}: "\u672D",
  \u{5287}: "\u5267",
  \u{5289}: "\u5218",
  \u{528a}: "\u523D",
  \u{528c}: "\u523F",
  \u{528d}: "\u5251",
  \u{5291}: "\u5242",
  \u{52bb}: "\u5321",
  \u{52c1}: "\u52B2",
  \u{52d5}: "\u52A8",
  \u{52d7}: "\u52D6",
  \u{52d9}: "\u52A1",
  \u{52db}: "\u52CB",
  \u{52dd}: "\u80DC",
  \u{52de}: "\u52B3",
  \u{52e2}: "\u52BF",
  \u{52e3}: "\u7EE9",
  \u{52e6}: "\u527F",
  \u{52e9}: "\u52DA",
  \u{52f1}: "\u52A2",
  \u{52f3}: "\u52CB",
  \u{52f5}: "\u52B1",
  \u{52f8}: "\u529D",
  \u{52fb}: "\u5300",
  \u{530b}: "\u9676",
  \u{532d}: "\u5326",
  \u{532f}: "\u6C47",
  \u{5331}: "\u532E",
  \u{5340}: "\u533A",
  \u{5344}: "\u5EFF",
  \u{5354}: "\u534F",
  \u{536c}: "\u6602",
  \u{5379}: "\u6064",
  \u{537b}: "\u5374",
  \u{5399}: "\u538D",
  \u{53ad}: "\u538C",
  \u{53b2}: "\u5389",
  \u{53b4}: "\u53A3",
  \u{53c3}: "\u53C2",
  \u{53e1}: "\u777F",
  \u{53e2}: "\u4E1B",
  \u{540b}: "\u5BF8",
  \u{540e}: "\u540E",
  \u{5433}: "\u5434",
  \u{5436}: "\u5450",
  \u{5442}: "\u5415",
  \u{544e}: "\u5C3A",
  \u{54b7}: "\u5555",
  \u{54bc}: "\u5459",
  \u{54e1}: "\u5458",
  \u{5504}: "\u5457",
  \u{551d}: "\u55CA",
  \u{5538}: "\u5FF5",
  \u{554f}: "\u95EE",
  \u{5553}: "\u542F",
  \u{5557}: "\u5556",
  \u{555e}: "\u54D1",
  \u{555f}: "\u542F",
  \u{5562}: "\u5521",
  \u{5563}: "\u8854",
  \u{558e}: "\u359E",
  \u{559a}: "\u5524",
  \u{55aa}: "\u4E27",
  \u{55ab}: "\u5403",
  \u{55ac}: "\u4E54",
  \u{55ae}: "\u5355",
  \u{55b2}: "\u54DF",
  \u{55c6}: "\u545B",
  \u{55c7}: "\u556C",
  \u{55ce}: "\u5417",
  \u{55da}: "\u545C",
  \u{55e9}: "\u5522",
  \u{55f6}: "\u54D4",
  \u{5606}: "\u53F9",
  \u{560d}: "\u55BD",
  \u{5614}: "\u5455",
  \u{5616}: "\u5567",
  \u{5617}: "\u5C1D",
  \u{561c}: "\u551B",
  \u{5629}: "\u54D7",
  \u{562e}: "\u5520",
  \u{562f}: "\u5578",
  \u{5630}: "\u53FD",
  \u{5635}: "\u54D3",
  \u{5638}: "\u5452",
  \u{5641}: "\u6076",
  \u{5653}: "\u5618",
  \u{565d}: "\u549D",
  \u{5660}: "\u54D2",
  \u{5665}: "\u54DD",
  \u{5666}: "\u54D5",
  \u{566f}: "\u55F3",
  \u{5672}: "\u54D9",
  \u{5674}: "\u55B7",
  \u{5678}: "\u5428",
  \u{5679}: "\u5F53",
  \u{5680}: "\u549B",
  \u{5687}: "\u5413",
  \u{568c}: "\u54DC",
  \u{5690}: "\u5C1D",
  \u{5695}: "\u565C",
  \u{5699}: "\u556E",
  \u{56a5}: "\u54BD",
  \u{56a6}: "\u5456",
  \u{56a8}: "\u5499",
  \u{56ae}: "\u5411",
  \u{56b3}: "\u55BE",
  \u{56b4}: "\u4E25",
  \u{56b6}: "\u5624",
  \u{56c0}: "\u556D",
  \u{56c1}: "\u55EB",
  \u{56c2}: "\u56A3",
  \u{56c5}: "\u5181",
  \u{56c8}: "\u5453",
  \u{56c9}: "\u5570",
  \u{56cc}: "\u82CF",
  \u{56d1}: "\u5631",
  \u{56d3}: "\u556E",
  \u{56ea}: "\u56F1",
  \u{5707}: "\u56F5",
  \u{570b}: "\u56FD",
  \u{570d}: "\u56F4",
  \u{570f}: "\u5708",
  \u{5712}: "\u56ED",
  \u{5713}: "\u5706",
  \u{5716}: "\u56FE",
  \u{5718}: "\u56E2",
  \u{5775}: "\u4E18",
  \u{57dc}: "\u91CE",
  \u{57e1}: "\u57AD",
  \u{57f7}: "\u6267",
  \u{57fc}: "\u5D0E",
  \u{5805}: "\u575A",
  \u{580a}: "\u57A9",
  \u{5816}: "\u57B4",
  \u{581d}: "\u57DA",
  \u{582f}: "\u5C27",
  \u{5831}: "\u62A5",
  \u{5834}: "\u573A",
  \u{584a}: "\u5757",
  \u{584b}: "\u8314",
  \u{584f}: "\u57B2",
  \u{5852}: "\u57D8",
  \u{5857}: "\u6D82",
  \u{585a}: "\u51A2",
  \u{5862}: "\u575E",
  \u{5864}: "\u57D9",
  \u{5875}: "\u5C18",
  \u{5879}: "\u5811",
  \u{588a}: "\u57AB",
  \u{5891}: "\u5892",
  \u{589c}: "\u5760",
  \u{58ab}: "\u6A3D",
  \u{58ae}: "\u5815",
  \u{58b3}: "\u575F",
  \u{58bb}: "\u5899",
  \u{58be}: "\u57A6",
  \u{58c7}: "\u575B",
  \u{58ce}: "\u57D9",
  \u{58d3}: "\u538B",
  \u{58d8}: "\u5792",
  \u{58d9}: "\u5739",
  \u{58da}: "\u5786",
  \u{58de}: "\u574F",
  \u{58df}: "\u5784",
  \u{58e2}: "\u575C",
  \u{58e9}: "\u575D",
  \u{58ef}: "\u58EE",
  \u{58fa}: "\u58F6",
  \u{58fd}: "\u5BFF",
  \u{5920}: "\u591F",
  \u{5922}: "\u68A6",
  \u{593e}: "\u5939",
  \u{5950}: "\u5942",
  \u{5967}: "\u5965",
  \u{5969}: "\u5941",
  \u{596a}: "\u593A",
  \u{596e}: "\u594B",
  \u{599d}: "\u5986",
  \u{59cd}: "\u59D7",
  \u{59e6}: "\u5978",
  \u{59ea}: "\u4F84",
  \u{5a1b}: "\u5A31",
  \u{5a41}: "\u5A04",
  \u{5a66}: "\u5987",
  \u{5a6c}: "\u6DEB",
  \u{5a6d}: "\u5A05",
  \u{5aa7}: "\u5A32",
  \u{5aae}: "\u5077",
  \u{5aaf}: "\u59AB",
  \u{5abc}: "\u5AAA",
  \u{5abd}: "\u5988",
  \u{5abf}: "\u6127",
  \u{5acb}: "\u8885",
  \u{5ad7}: "\u59AA",
  \u{5af5}: "\u59A9",
  \u{5afb}: "\u5A34",
  \u{5aff}: "\u5A73",
  \u{5b08}: "\u5A06",
  \u{5b0b}: "\u5A75",
  \u{5b0c}: "\u5A07",
  \u{5b19}: "\u5AF1",
  \u{5b1d}: "\u8885",
  \u{5b21}: "\u5AD2",
  \u{5b24}: "\u5B37",
  \u{5b2a}: "\u5AD4",
  \u{5b2d}: "\u5976",
  \u{5b30}: "\u5A74",
  \u{5b38}: "\u5A76",
  \u{5b43}: "\u5A18",
  \u{5b4c}: "\u5A08",
  \u{5b6b}: "\u5B59",
  \u{5b78}: "\u5B66",
  \u{5b7f}: "\u5B6A",
  \u{5bae}: "\u5BAB",
  \u{5bd8}: "\u7F6E",
  \u{5be2}: "\u5BDD",
  \u{5be6}: "\u5B9E",
  \u{5be7}: "\u5B81",
  \u{5be9}: "\u5BA1",
  \u{5beb}: "\u5199",
  \u{5bec}: "\u5BBD",
  \u{5bf5}: "\u5BA0",
  \u{5bf6}: "\u5B9D",
  \u{5c07}: "\u5C06",
  \u{5c08}: "\u4E13",
  \u{5c0b}: "\u5BFB",
  \u{5c0d}: "\u5BF9",
  \u{5c0e}: "\u5BFC",
  \u{5c37}: "\u5C34",
  \u{5c46}: "\u5C4A",
  \u{5c4d}: "\u5C38",
  \u{5c5c}: "\u5C49",
  \u{5c5d}: "\u6249",
  \u{5c62}: "\u5C61",
  \u{5c64}: "\u5C42",
  \u{5c68}: "\u5C66",
  \u{5c6c}: "\u5C5E",
  \u{5ca1}: "\u5188",
  \u{5cf4}: "\u5C98",
  \u{5cf6}: "\u5C9B",
  \u{5cfd}: "\u5CE1",
  \u{5d0d}: "\u5D03",
  \u{5d11}: "\u6606",
  \u{5d17}: "\u5C97",
  \u{5d19}: "\u4ED1",
  \u{5d20}: "\u5CBD",
  \u{5d22}: "\u5CE5",
  \u{5d33}: "\u5D5B",
  \u{5d50}: "\u5C9A",
  \u{5d52}: "\u5CA9",
  \u{5d81}: "\u5D5D",
  \u{5d84}: "\u5D2D",
  \u{5d87}: "\u5C96",
  \u{5d94}: "\u5D5A",
  \u{5d97}: "\u5D02",
  \u{5da0}: "\u5CE4",
  \u{5da2}: "\u5CE3",
  \u{5da7}: "\u5CC4",
  \u{5da8}: "\u5CC3",
  \u{5db8}: "\u5D58",
  \u{5dba}: "\u5CAD",
  \u{5dbc}: "\u5C7F",
  \u{5dbd}: "\u5CB3",
  \u{5dcb}: "\u5CBF",
  \u{5dd2}: "\u5CE6",
  \u{5dd4}: "\u5DC5",
  \u{5dd6}: "\u5CA9",
  \u{5df0}: "\u5DEF",
  \u{5df9}: "\u537A",
  \u{5e25}: "\u5E05",
  \u{5e2b}: "\u5E08",
  \u{5e33}: "\u5E10",
  \u{5e36}: "\u5E26",
  \u{5e40}: "\u5E27",
  \u{5e43}: "\u5E0F",
  \u{5e57}: "\u5E3C",
  \u{5e58}: "\u5E3B",
  \u{5e5f}: "\u5E1C",
  \u{5e63}: "\u5E01",
  \u{5e6b}: "\u5E2E",
  \u{5e6c}: "\u5E31",
  \u{5e77}: "\u5E76",
  \u{5e79}: "\u5E72",
  \u{5e7e}: "\u51E0",
  \u{5e82}: "\u4EC4",
  \u{5eab}: "\u5E93",
  \u{5ec1}: "\u5395",
  \u{5ec2}: "\u53A2",
  \u{5ec4}: "\u53A9",
  \u{5ec8}: "\u53A6",
  \u{5ece}: "\u5EBC",
  \u{5eda}: "\u53A8",
  \u{5edd}: "\u53AE",
  \u{5edf}: "\u5E99",
  \u{5ee0}: "\u5382",
  \u{5ee1}: "\u5E91",
  \u{5ee2}: "\u5E9F",
  \u{5ee3}: "\u5E7F",
  \u{5ee9}: "\u5EEA",
  \u{5eec}: "\u5E90",
  \u{5ef1}: "\u75C8",
  \u{5ef3}: "\u5385",
  \u{5f12}: "\u5F11",
  \u{5f14}: "\u540A",
  \u{5f33}: "\u5F2A",
  \u{5f35}: "\u5F20",
  \u{5f37}: "\u5F3A",
  \u{5f46}: "\u522B",
  \u{5f48}: "\u5F39",
  \u{5f4c}: "\u5F25",
  \u{5f4e}: "\u5F2F",
  \u{5f59}: "\u6C47",
  \u{5f5a}: "\u6C47",
  \u{5f65}: "\u5F66",
  \u{5f6b}: "\u96D5",
  \u{5f7f}: "\u4F5B",
  \u{5f8c}: "\u540E",
  \u{5f91}: "\u5F84",
  \u{5f9e}: "\u4ECE",
  \u{5fa0}: "\u5F95",
  \u{5fa9}: "\u590D",
  \u{5fac}: "\u65C1",
  \u{5fb5}: "\u5F81",
  \u{5fb9}: "\u5F7B",
  \u{6046}: "\u6052",
  \u{6065}: "\u803B",
  \u{6085}: "\u60A6",
  \u{60b5}: "\u6005",
  \u{60b6}: "\u95F7",
  \u{60bd}: "\u51C4",
  \u{60c7}: "\u6566",
  \u{60e1}: "\u6076",
  \u{60f1}: "\u607C",
  \u{60f2}: "\u607D",
  \u{60f7}: "\u8822",
  \u{60fb}: "\u607B",
  \u{611b}: "\u7231",
  \u{611c}: "\u60EC",
  \u{6128}: "\u60AB",
  \u{6134}: "\u6006",
  \u{6137}: "\u607A",
  \u{613e}: "\u5FFE",
  \u{6144}: "\u6817",
  \u{6147}: "\u6BB7",
  \u{614b}: "\u6001",
  \u{614d}: "\u6120",
  \u{6158}: "\u60E8",
  \u{615a}: "\u60ED",
  \u{615f}: "\u6078",
  \u{6163}: "\u60EF",
  \u{616a}: "\u6004",
  \u{616b}: "\u6002",
  \u{616e}: "\u8651",
  \u{6173}: "\u60AD",
  \u{6176}: "\u5E86",
  \u{617c}: "\u621A",
  \u{617e}: "\u6B32",
  \u{6182}: "\u5FE7",
  \u{618a}: "\u60EB",
  \u{6190}: "\u601C",
  \u{6191}: "\u51ED",
  \u{6192}: "\u6126",
  \u{619a}: "\u60EE",
  \u{61a4}: "\u6124",
  \u{61ab}: "\u60AF",
  \u{61ae}: "\u6003",
  \u{61b2}: "\u5BAA",
  \u{61b6}: "\u5FC6",
  \u{61c3}: "\u52E4",
  \u{61c7}: "\u6073",
  \u{61c9}: "\u5E94",
  \u{61cc}: "\u603F",
  \u{61cd}: "\u61D4",
  \u{61de}: "\u8499",
  \u{61df}: "\u603C",
  \u{61e3}: "\u61D1",
  \u{61e8}: "\u6079",
  \u{61f2}: "\u60E9",
  \u{61f6}: "\u61D2",
  \u{61f7}: "\u6000",
  \u{61f8}: "\u60AC",
  \u{61fa}: "\u5FCF",
  \u{61fc}: "\u60E7",
  \u{61fe}: "\u6151",
  \u{6200}: "\u604B",
  \u{6207}: "\u6206",
  \u{6209}: "\u94BA",
  \u{6214}: "\u620B",
  \u{6227}: "\u6217",
  \u{6229}: "\u622C",
  \u{6230}: "\u6218",
  \u{6232}: "\u620F",
  \u{6236}: "\u6237",
  \u{6250}: "\u4EC2",
  \u{625e}: "\u634D",
  \u{6271}: "\u63D2",
  \u{627a}: "\u62B5",
  \u{6283}: "\u62DA",
  \u{6294}: "\u62B1",
  \u{62b4}: "\u66F3",
  \u{62cb}: "\u629B",
  \u{62d1}: "\u94B3",
  \u{630c}: "\u683C",
  \u{6336}: "\u5C40",
  \u{633e}: "\u631F",
  \u{6368}: "\u820D",
  \u{636b}: "\u626A",
  \u{6372}: "\u5377",
  \u{6383}: "\u626B",
  \u{6384}: "\u62A1",
  \u{6386}: "\u39CF",
  \u{6397}: "\u631C",
  \u{6399}: "\u6323",
  \u{639b}: "\u6302",
  \u{63a1}: "\u91C7",
  \u{63c0}: "\u62E3",
  \u{63da}: "\u626C",
  \u{63db}: "\u6362",
  \u{63ee}: "\u6325",
  \u{63f9}: "\u80CC",
  \u{6406}: "\u6784",
  \u{640d}: "\u635F",
  \u{6416}: "\u6447",
  \u{6417}: "\u6363",
  \u{641f}: "\u64C0",
  \u{6425}: "\u6376",
  \u{6428}: "\u6253",
  \u{642f}: "\u638F",
  \u{6436}: "\u62A2",
  \u{643e}: "\u69A8",
  \u{6440}: "\u6342",
  \u{6443}: "\u625B",
  \u{6451}: "\u63B4",
  \u{645c}: "\u63BC",
  \u{645f}: "\u6402",
  \u{646f}: "\u631A",
  \u{6473}: "\u62A0",
  \u{6476}: "\u629F",
  \u{647b}: "\u63BA",
  \u{6488}: "\u635E",
  \u{648f}: "\u6326",
  \u{6490}: "\u6491",
  \u{6493}: "\u6320",
  \u{649a}: "\u62C8",
  \u{649f}: "\u6322",
  \u{64a2}: "\u63B8",
  \u{64a3}: "\u63B8",
  \u{64a5}: "\u62E8",
  \u{64a6}: "\u626F",
  \u{64ab}: "\u629A",
  \u{64b2}: "\u6251",
  \u{64b3}: "\u63FF",
  \u{64bb}: "\u631E",
  \u{64be}: "\u631D",
  \u{64bf}: "\u6361",
  \u{64c1}: "\u62E5",
  \u{64c4}: "\u63B3",
  \u{64c7}: "\u62E9",
  \u{64ca}: "\u51FB",
  \u{64cb}: "\u6321",
  \u{64d3}: "\u39DF",
  \u{64d4}: "\u62C5",
  \u{64da}: "\u636E",
  \u{64e0}: "\u6324",
  \u{64e1}: "\u62AC",
  \u{64e3}: "\u6363",
  \u{64ec}: "\u62DF",
  \u{64ef}: "\u6448",
  \u{64f0}: "\u62E7",
  \u{64f1}: "\u6401",
  \u{64f2}: "\u63B7",
  \u{64f4}: "\u6269",
  \u{64f7}: "\u64B7",
  \u{64fa}: "\u6446",
  \u{64fb}: "\u64DE",
  \u{64fc}: "\u64B8",
  \u{64fe}: "\u6270",
  \u{6504}: "\u6445",
  \u{6506}: "\u64B5",
  \u{650f}: "\u62E2",
  \u{6514}: "\u62E6",
  \u{6516}: "\u6484",
  \u{6519}: "\u6400",
  \u{651b}: "\u64BA",
  \u{651c}: "\u643A",
  \u{651d}: "\u6444",
  \u{6522}: "\u6512",
  \u{6523}: "\u631B",
  \u{6524}: "\u644A",
  \u{652a}: "\u6405",
  \u{652c}: "\u63FD",
  \u{6537}: "\u8003",
  \u{6557}: "\u8D25",
  \u{6558}: "\u53D9",
  \u{6575}: "\u654C",
  \u{6578}: "\u6570",
  \u{6582}: "\u655B",
  \u{6583}: "\u6BD9",
  \u{6595}: "\u6593",
  \u{65ac}: "\u65A9",
  \u{65b7}: "\u65AD",
  \u{65bc}: "\u4E8E",
  \u{65c2}: "\u65D7",
  \u{65db}: "\u5E61",
  \u{6607}: "\u5347",
  \u{6642}: "\u65F6",
  \u{6649}: "\u664B",
  \u{665d}: "\u663C",
  \u{665e}: "\u66E6",
  \u{6662}: "\u6670",
  \u{6673}: "\u6670",
  \u{667b}: "\u6697",
  \u{6688}: "\u6655",
  \u{6689}: "\u6656",
  \u{6698}: "\u9633",
  \u{66a2}: "\u7545",
  \u{66ab}: "\u6682",
  \u{66b1}: "\u6635",
  \u{66b8}: "\u4E86",
  \u{66c4}: "\u6654",
  \u{66c6}: "\u5386",
  \u{66c7}: "\u6619",
  \u{66c9}: "\u6653",
  \u{66cf}: "\u5411",
  \u{66d6}: "\u66A7",
  \u{66e0}: "\u65F7",
  \u{66e8}: "\u663D",
  \u{66ec}: "\u6652",
  \u{66f8}: "\u4E66",
  \u{6703}: "\u4F1A",
  \u{6722}: "\u671B",
  \u{6727}: "\u80E7",
  \u{672e}: "\u672F",
  \u{6747}: "\u572C",
  \u{6771}: "\u4E1C",
  \u{67b4}: "\u62D0",
  \u{67f5}: "\u6805",
  \u{67fa}: "\u62D0",
  \u{6812}: "\u65EC",
  \u{686e}: "\u676F",
  \u{687f}: "\u6746",
  \u{6894}: "\u6800",
  \u{6898}: "\u67A7",
  \u{689d}: "\u6761",
  \u{689f}: "\u67AD",
  \u{68b1}: "\u6346",
  \u{68c4}: "\u5F03",
  \u{68d6}: "\u67A8",
  \u{68d7}: "\u67A3",
  \u{68df}: "\u680B",
  \u{68e1}: "\u3B4E",
  \u{68e7}: "\u6808",
  \u{68f2}: "\u6816",
  \u{690f}: "\u6860",
  \u{6944}: "\u533E",
  \u{694a}: "\u6768",
  \u{6953}: "\u67AB",
  \u{6959}: "\u8302",
  \u{695c}: "\u80E1",
  \u{6968}: "\u6862",
  \u{696d}: "\u4E1A",
  \u{6975}: "\u6781",
  \u{69a6}: "\u5E72",
  \u{69aa}: "\u6769",
  \u{69ae}: "\u8363",
  \u{69bf}: "\u6864",
  \u{69c3}: "\u76D8",
  \u{69cb}: "\u6784",
  \u{69cd}: "\u67AA",
  \u{69d3}: "\u6760",
  \u{69e7}: "\u6920",
  \u{69e8}: "\u6901",
  \u{69f3}: "\u6868",
  \u{6a01}: "\u6869",
  \u{6a02}: "\u4E50",
  \u{6a05}: "\u679E",
  \u{6a11}: "\u6881",
  \u{6a13}: "\u697C",
  \u{6a19}: "\u6807",
  \u{6a1e}: "\u67A2",
  \u{6a23}: "\u6837",
  \u{6a38}: "\u6734",
  \u{6a39}: "\u6811",
  \u{6a3a}: "\u6866",
  \u{6a48}: "\u6861",
  \u{6a4b}: "\u6865",
  \u{6a5f}: "\u673A",
  \u{6a62}: "\u692D",
  \u{6a66}: "\u5E62",
  \u{6a6b}: "\u6A2A",
  \u{6a81}: "\u6AA9",
  \u{6a89}: "\u67FD",
  \u{6a94}: "\u6863",
  \u{6a9c}: "\u6867",
  \u{6a9f}: "\u69DA",
  \u{6aa2}: "\u68C0",
  \u{6aa3}: "\u6A2F",
  \u{6aaf}: "\u53F0",
  \u{6ab3}: "\u69DF",
  \u{6ab8}: "\u67E0",
  \u{6abb}: "\u69DB",
  \u{6ac2}: "\u68F9",
  \u{6ac3}: "\u67DC",
  \u{6ad0}: "\u7D2F",
  \u{6ad3}: "\u6A79",
  \u{6ada}: "\u6988",
  \u{6adb}: "\u6809",
  \u{6add}: "\u691F",
  \u{6ade}: "\u6A7C",
  \u{6adf}: "\u680E",
  \u{6ae5}: "\u6A71",
  \u{6ae7}: "\u69E0",
  \u{6ae8}: "\u680C",
  \u{6aea}: "\u67A5",
  \u{6aeb}: "\u6A65",
  \u{6aec}: "\u6987",
  \u{6af3}: "\u680A",
  \u{6af8}: "\u6989",
  \u{6afa}: "\u68C2",
  \u{6afb}: "\u6A31",
  \u{6b04}: "\u680F",
  \u{6b0a}: "\u6743",
  \u{6b0f}: "\u6924",
  \u{6b12}: "\u683E",
  \u{6b16}: "\u6984",
  \u{6b1e}: "\u68C2",
  \u{6b38}: "\u5509",
  \u{6b3d}: "\u94A6",
  \u{6b4e}: "\u53F9",
  \u{6b50}: "\u6B27",
  \u{6b5f}: "\u6B24",
  \u{6b61}: "\u6B22",
  \u{6b72}: "\u5C81",
  \u{6b77}: "\u5386",
  \u{6b78}: "\u5F52",
  \u{6b7f}: "\u6B81",
  \u{6b80}: "\u592D",
  \u{6b98}: "\u6B8B",
  \u{6b9e}: "\u6B92",
  \u{6ba4}: "\u6B87",
  \u{6bab}: "\u6B9A",
  \u{6bad}: "\u50F5",
  \u{6bae}: "\u6B93",
  \u{6baf}: "\u6BA1",
  \u{6bb2}: "\u6B7C",
  \u{6bba}: "\u6740",
  \u{6bbc}: "\u58F3",
  \u{6bbd}: "\u80B4",
  \u{6bc0}: "\u6BC1",
  \u{6bc6}: "\u6BB4",
  \u{6bcc}: "\u6BCB",
  \u{6bd8}: "\u6BD7",
  \u{6bec}: "\u7403",
  \u{6bff}: "\u6BF5",
  \u{6c08}: "\u6BE1",
  \u{6c0c}: "\u6C07",
  \u{6c23}: "\u6C14",
  \u{6c2b}: "\u6C22",
  \u{6c2c}: "\u6C29",
  \u{6c33}: "\u6C32",
  \u{6c3e}: "\u6CDB",
  \u{6c4d}: "\u4E38",
  \u{6c4e}: "\u6CDB",
  \u{6c59}: "\u6C61",
  \u{6c7a}: "\u51B3",
  \u{6c8d}: "\u51B1",
  \u{6c92}: "\u6CA1",
  \u{6c96}: "\u51B2",
  \u{6cc1}: "\u51B5",
  \u{6cdd}: "\u6EAF",
  \u{6d1f}: "\u6D95",
  \u{6d29}: "\u6CC4",
  \u{6d36}: "\u6C79",
  \u{6d6c}: "\u91CC",
  \u{6d79}: "\u6D43",
  \u{6d87}: "\u6CFE",
  \u{6dbc}: "\u51C9",
  \u{6dd2}: "\u51C4",
  \u{6dda}: "\u6CEA",
  \u{6de5}: "\u6E0C",
  \u{6de8}: "\u51C0",
  \u{6dea}: "\u6CA6",
  \u{6df5}: "\u6E0A",
  \u{6df6}: "\u6D9E",
  \u{6dfa}: "\u6D45",
  \u{6e19}: "\u6DA3",
  \u{6e1b}: "\u51CF",
  \u{6e22}: "\u6CA8",
  \u{6e26}: "\u6DA1",
  \u{6e2c}: "\u6D4B",
  \u{6e3e}: "\u6D51",
  \u{6e4a}: "\u51D1",
  \u{6e5e}: "\u6D48",
  \u{6e63}: "\u95F5",
  \u{6e67}: "\u6D8C",
  \u{6e6f}: "\u6C64",
  \u{6e88}: "\u6CA9",
  \u{6e96}: "\u51C6",
  \u{6e9d}: "\u6C9F",
  \u{6eab}: "\u6E29",
  \u{6eae}: "\u6D49",
  \u{6eb3}: "\u6DA2",
  \u{6ebc}: "\u6E7F",
  \u{6ec4}: "\u6CA7",
  \u{6ec5}: "\u706D",
  \u{6ecc}: "\u6DA4",
  \u{6ece}: "\u8365",
  \u{6eec}: "\u6CAA",
  \u{6eef}: "\u6EDE",
  \u{6ef2}: "\u6E17",
  \u{6ef7}: "\u5364",
  \u{6ef8}: "\u6D52",
  \u{6efb}: "\u6D50",
  \u{6efe}: "\u6EDA",
  \u{6eff}: "\u6EE1",
  \u{6f01}: "\u6E14",
  \u{6f0a}: "\u6E87",
  \u{6f1a}: "\u6CA4",
  \u{6f22}: "\u6C49",
  \u{6f23}: "\u6D9F",
  \u{6f2c}: "\u6E0D",
  \u{6f32}: "\u6DA8",
  \u{6f35}: "\u6E86",
  \u{6f38}: "\u6E10",
  \u{6f3f}: "\u6D46",
  \u{6f41}: "\u988D",
  \u{6f51}: "\u6CFC",
  \u{6f54}: "\u6D01",
  \u{6f5b}: "\u6F5C",
  \u{6f5f}: "\u8204",
  \u{6f64}: "\u6DA6",
  \u{6f6f}: "\u6D54",
  \u{6f70}: "\u6E83",
  \u{6f77}: "\u6ED7",
  \u{6f7f}: "\u6DA0",
  \u{6f80}: "\u6DA9",
  \u{6f82}: "\u6F84",
  \u{6f86}: "\u6D47",
  \u{6f87}: "\u6D9D",
  \u{6f94}: "\u6D69",
  \u{6f97}: "\u6DA7",
  \u{6fa0}: "\u6E11",
  \u{6fa4}: "\u6CFD",
  \u{6fa6}: "\u6EEA",
  \u{6fa9}: "\u6CF6",
  \u{6fae}: "\u6D4D",
  \u{6fb1}: "\u6DC0",
  \u{6fbe}: "\u3CE0",
  \u{6fc1}: "\u6D4A",
  \u{6fc3}: "\u6D53",
  \u{6fd5}: "\u6E7F",
  \u{6fd8}: "\u6CDE",
  \u{6fdb}: "\u8499",
  \u{6fdc}: "\u6D55",
  \u{6fdf}: "\u6D4E",
  \u{6fe4}: "\u6D9B",
  \u{6feb}: "\u6EE5",
  \u{6fec}: "\u6D5A",
  \u{6ff0}: "\u6F4D",
  \u{6ff1}: "\u6EE8",
  \u{6ffa}: "\u6E85",
  \u{6ffc}: "\u6CFA",
  \u{6ffe}: "\u6EE4",
  \u{7001}: "\u6F3E",
  \u{7005}: "\u6EE2",
  \u{7006}: "\u6E0E",
  \u{7009}: "\u6CFB",
  \u{700b}: "\u6C88",
  \u{700f}: "\u6D4F",
  \u{7015}: "\u6FD2",
  \u{7018}: "\u6CF8",
  \u{701d}: "\u6CA5",
  \u{701f}: "\u6F47",
  \u{7020}: "\u6F46",
  \u{7026}: "\u6F74",
  \u{7027}: "\u6CF7",
  \u{7028}: "\u6FD1",
  \u{7030}: "\u5F25",
  \u{7032}: "\u6F4B",
  \u{703e}: "\u6F9C",
  \u{7043}: "\u6CA3",
  \u{7044}: "\u6EE0",
  \u{7051}: "\u6D12",
  \u{7055}: "\u6F13",
  \u{7058}: "\u6EE9",
  \u{705d}: "\u704F",
  \u{7063}: "\u6E7E",
  \u{7064}: "\u6EE6",
  \u{7069}: "\u6EDF",
  \u{707d}: "\u707E",
  \u{70a4}: "\u7167",
  \u{70b0}: "\u70AE",
  \u{70ba}: "\u4E3A",
  \u{70cf}: "\u4E4C",
  \u{70f4}: "\u70C3",
  \u{7121}: "\u65E0",
  \u{7149}: "\u70BC",
  \u{7152}: "\u709C",
  \u{7156}: "\u6696",
  \u{7159}: "\u70DF",
  \u{7162}: "\u8315",
  \u{7165}: "\u7115",
  \u{7169}: "\u70E6",
  \u{716c}: "\u7080",
  \u{7192}: "\u8367",
  \u{7197}: "\u709D",
  \u{71b1}: "\u70ED",
  \u{71be}: "\u70BD",
  \u{71c1}: "\u70E8",
  \u{71c4}: "\u7130",
  \u{71c8}: "\u706F",
  \u{71c9}: "\u7096",
  \u{71d0}: "\u78F7",
  \u{71d2}: "\u70E7",
  \u{71d9}: "\u70EB",
  \u{71dc}: "\u7116",
  \u{71df}: "\u8425",
  \u{71e6}: "\u707F",
  \u{71ec}: "\u6BC1",
  \u{71ed}: "\u70DB",
  \u{71f4}: "\u70E9",
  \u{71fb}: "\u718F",
  \u{71fc}: "\u70EC",
  \u{71fe}: "\u7118",
  \u{71ff}: "\u8000",
  \u{720d}: "\u70C1",
  \u{7210}: "\u7089",
  \u{721b}: "\u70C2",
  \u{722d}: "\u4E89",
  \u{7232}: "\u4E3A",
  \u{723a}: "\u7237",
  \u{723e}: "\u5C14",
  \u{7246}: "\u5899",
  \u{7258}: "\u724D",
  \u{7260}: "\u5B83",
  \u{7274}: "\u62B5",
  \u{727d}: "\u7275",
  \u{7296}: "\u8366",
  \u{729b}: "\u7266",
  \u{72a2}: "\u728A",
  \u{72a7}: "\u727A",
  \u{72c0}: "\u72B6",
  \u{72da}: "\u65E6",
  \u{72f9}: "\u72ED",
  \u{72fd}: "\u72C8",
  \u{7319}: "\u72F0",
  \u{7336}: "\u72B9",
  \u{733b}: "\u72F2",
  \u{7341}: "\u72B8",
  \u{7343}: "\u5446",
  \u{7344}: "\u72F1",
  \u{7345}: "\u72EE",
  \u{734e}: "\u5956",
  \u{7368}: "\u72EC",
  \u{736a}: "\u72EF",
  \u{736b}: "\u7303",
  \u{736e}: "\u72DD",
  \u{7370}: "\u72DE",
  \u{7372}: "\u83B7",
  \u{7375}: "\u730E",
  \u{7377}: "\u72B7",
  \u{7378}: "\u517D",
  \u{737a}: "\u736D",
  \u{737b}: "\u732E",
  \u{737c}: "\u7315",
  \u{7380}: "\u7321",
  \u{7385}: "\u5999",
  \u{7386}: "\u5179",
  \u{73a8}: "\u73CF",
  \u{73ea}: "\u572D",
  \u{73ee}: "\u4F69",
  \u{73fe}: "\u73B0",
  \u{7431}: "\u96D5",
  \u{743a}: "\u73D0",
  \u{743f}: "\u73F2",
  \u{744b}: "\u73AE",
  \u{7463}: "\u7410",
  \u{7464}: "\u7476",
  \u{7469}: "\u83B9",
  \u{746a}: "\u739B",
  \u{746f}: "\u7405",
  \u{7472}: "\u73B1",
  \u{7489}: "\u740F",
  \u{74a1}: "\u740E",
  \u{74a3}: "\u7391",
  \u{74a6}: "\u7477",
  \u{74b0}: "\u73AF",
  \u{74bd}: "\u73BA",
  \u{74bf}: "\u7487",
  \u{74ca}: "\u743C",
  \u{74cf}: "\u73D1",
  \u{74d4}: "\u748E",
  \u{74d6}: "\u9576",
  \u{74da}: "\u74D2",
  \u{750c}: "\u74EF",
  \u{7515}: "\u74EE",
  \u{7522}: "\u4EA7",
  \u{7523}: "\u4EA7",
  \u{7526}: "\u82CF",
  \u{752a}: "\u89D2",
  \u{755d}: "\u4EA9",
  \u{7562}: "\u6BD5",
  \u{756b}: "\u753B",
  \u{756c}: "\u7572",
  \u{7570}: "\u5F02",
  \u{7576}: "\u5F53",
  \u{7587}: "\u7574",
  \u{758a}: "\u53E0",
  \u{75bf}: "\u75F1",
  \u{75d9}: "\u75C9",
  \u{75e0}: "\u9178",
  \u{75f2}: "\u9EBB",
  \u{75f3}: "\u9EBB",
  \u{75fa}: "\u75F9",
  \u{75fe}: "\u75B4",
  \u{7602}: "\u75D6",
  \u{7609}: "\u6108",
  \u{760b}: "\u75AF",
  \u{760d}: "\u75A1",
  \u{7613}: "\u75EA",
  \u{761e}: "\u7617",
  \u{7621}: "\u75AE",
  \u{7627}: "\u759F",
  \u{763a}: "\u7618",
  \u{763b}: "\u7618",
  \u{7642}: "\u7597",
  \u{7646}: "\u75E8",
  \u{7647}: "\u75EB",
  \u{7649}: "\u7605",
  \u{7652}: "\u6108",
  \u{7658}: "\u75A0",
  \u{765f}: "\u762A",
  \u{7661}: "\u75F4",
  \u{7662}: "\u75D2",
  \u{7664}: "\u7596",
  \u{7665}: "\u75C7",
  \u{7667}: "\u75AC",
  \u{7669}: "\u765E",
  \u{766c}: "\u7663",
  \u{766d}: "\u763F",
  \u{766e}: "\u763E",
  \u{7670}: "\u75C8",
  \u{7671}: "\u762B",
  \u{7672}: "\u766B",
  \u{767c}: "\u53D1",
  \u{7681}: "\u7682",
  \u{769a}: "\u7691",
  \u{76b0}: "\u75B1",
  \u{76b8}: "\u76B2",
  \u{76ba}: "\u76B1",
  \u{76c3}: "\u676F",
  \u{76dc}: "\u76D7",
  \u{76de}: "\u76CF",
  \u{76e1}: "\u5C3D",
  \u{76e3}: "\u76D1",
  \u{76e4}: "\u76D8",
  \u{76e7}: "\u5362",
  \u{76ea}: "\u8361",
  \u{7725}: "\u7726",
  \u{773e}: "\u4F17",
  \u{774f}: "\u56F0",
  \u{775c}: "\u7741",
  \u{775e}: "\u7750",
  \u{776a}: "\u777E",
  \u{7787}: "\u772F",
  \u{7798}: "\u770D",
  \u{779c}: "\u4056",
  \u{779e}: "\u7792",
  \u{77bc}: "\u7751",
  \u{77c7}: "\u8499",
  \u{77d3}: "\u772C",
  \u{77da}: "\u77A9",
  \u{77ef}: "\u77EB",
  \u{7832}: "\u70AE",
  \u{7843}: "\u6731",
  \u{7864}: "\u7856",
  \u{7868}: "\u7817",
  \u{786f}: "\u781A",
  \u{7895}: "\u5D0E",
  \u{78a9}: "\u7855",
  \u{78aa}: "\u7827",
  \u{78ad}: "\u7800",
  \u{78b8}: "\u781C",
  \u{78ba}: "\u786E",
  \u{78bc}: "\u7801",
  \u{78d1}: "\u7859",
  \u{78da}: "\u7816",
  \u{78e3}: "\u789C",
  \u{78e7}: "\u789B",
  \u{78ef}: "\u77F6",
  \u{78fd}: "\u7857",
  \u{7904}: "\u785A",
  \u{790e}: "\u7840",
  \u{7919}: "\u788D",
  \u{7926}: "\u77FF",
  \u{792a}: "\u783A",
  \u{792b}: "\u783E",
  \u{792c}: "\u77FE",
  \u{7931}: "\u783B",
  \u{7942}: "\u4ED6",
  \u{7945}: "\u7946",
  \u{7947}: "\u53EA",
  \u{7950}: "\u4F51",
  \u{797c}: "\u88F8",
  \u{797f}: "\u7984",
  \u{798d}: "\u7978",
  \u{798e}: "\u796F",
  \u{7995}: "\u794E",
  \u{79a6}: "\u5FA1",
  \u{79aa}: "\u7985",
  \u{79ae}: "\u793C",
  \u{79b1}: "\u7977",
  \u{79bf}: "\u79C3",
  \u{79c8}: "\u7C7C",
  \u{79cf}: "\u8017",
  \u{7a05}: "\u7A0E",
  \u{7a08}: "\u79C6",
  \u{7a1c}: "\u68F1",
  \u{7a1f}: "\u7980",
  \u{7a28}: "\u6241",
  \u{7a2e}: "\u79CD",
  \u{7a31}: "\u79F0",
  \u{7a40}: "\u8C37",
  \u{7a47}: "\u415F",
  \u{7a4c}: "\u7A23",
  \u{7a4d}: "\u79EF",
  \u{7a4e}: "\u9896",
  \u{7a61}: "\u7A51",
  \u{7a62}: "\u79FD",
  \u{7a68}: "\u9893",
  \u{7a69}: "\u7A33",
  \u{7a6b}: "\u83B7",
  \u{7aa9}: "\u7A9D",
  \u{7aaa}: "\u6D3C",
  \u{7aae}: "\u7A77",
  \u{7aaf}: "\u7A91",
  \u{7ab5}: "\u7A8E",
  \u{7ab6}: "\u7AAD",
  \u{7aba}: "\u7AA5",
  \u{7ac4}: "\u7A9C",
  \u{7ac5}: "\u7A8D",
  \u{7ac7}: "\u7AA6",
  \u{7aca}: "\u7A83",
  \u{7af6}: "\u7ADE",
  \u{7b3b}: "\u7B47",
  \u{7b46}: "\u7B14",
  \u{7b4d}: "\u7B0B",
  \u{7b67}: "\u7B15",
  \u{7b74}: "\u7B56",
  \u{7b84}: "\u7B85",
  \u{7b87}: "\u4E2A",
  \u{7b8b}: "\u7B3A",
  \u{7b8f}: "\u7B5D",
  \u{7ba0}: "\u68F0",
  \u{7bc0}: "\u8282",
  \u{7bc4}: "\u8303",
  \u{7bc9}: "\u7B51",
  \u{7bcb}: "\u7BA7",
  \u{7bdb}: "\u7BAC",
  \u{7be0}: "\u7B71",
  \u{7be4}: "\u7B03",
  \u{7be9}: "\u7B5B",
  \u{7bf2}: "\u5F57",
  \u{7bf3}: "\u7B5A",
  \u{7c00}: "\u7BA6",
  \u{7c0d}: "\u7BD3",
  \u{7c11}: "\u84D1",
  \u{7c1e}: "\u7BAA",
  \u{7c21}: "\u7B80",
  \u{7c23}: "\u7BD1",
  \u{7c2b}: "\u7BAB",
  \u{7c37}: "\u6A90",
  \u{7c3d}: "\u7B7E",
  \u{7c3e}: "\u5E18",
  \u{7c43}: "\u7BEE",
  \u{7c4c}: "\u7B79",
  \u{7c50}: "\u85E4",
  \u{7c59}: "\u7B93",
  \u{7c5c}: "\u7BA8",
  \u{7c5f}: "\u7C41",
  \u{7c60}: "\u7B3C",
  \u{7c64}: "\u7B7E",
  \u{7c65}: "\u9FA0",
  \u{7c69}: "\u7B3E",
  \u{7c6a}: "\u7C16",
  \u{7c6c}: "\u7BF1",
  \u{7c6e}: "\u7BA9",
  \u{7c72}: "\u5401",
  \u{7ca7}: "\u5986",
  \u{7cb5}: "\u7CA4",
  \u{7cdd}: "\u7CC1",
  \u{7cde}: "\u7CAA",
  \u{7ce7}: "\u7CAE",
  \u{7cf0}: "\u56E2",
  \u{7cf2}: "\u7C9D",
  \u{7cf4}: "\u7C74",
  \u{7cf6}: "\u7C9C",
  \u{7cfe}: "\u7EA0",
  \u{7d00}: "\u7EAA",
  \u{7d02}: "\u7EA3",
  \u{7d04}: "\u7EA6",
  \u{7d05}: "\u7EA2",
  \u{7d06}: "\u7EA1",
  \u{7d07}: "\u7EA5",
  \u{7d08}: "\u7EA8",
  \u{7d09}: "\u7EAB",
  \u{7d0b}: "\u7EB9",
  \u{7d0d}: "\u7EB3",
  \u{7d10}: "\u7EBD",
  \u{7d13}: "\u7EBE",
  \u{7d14}: "\u7EAF",
  \u{7d15}: "\u7EB0",
  \u{7d16}: "\u7EBC",
  \u{7d17}: "\u7EB1",
  \u{7d18}: "\u7EAE",
  \u{7d19}: "\u7EB8",
  \u{7d1a}: "\u7EA7",
  \u{7d1b}: "\u7EB7",
  \u{7d1c}: "\u7EAD",
  \u{7d1d}: "\u7EB4",
  \u{7d21}: "\u7EBA",
  \u{7d2c}: "\u4337",
  \u{7d2e}: "\u624E",
  \u{7d30}: "\u7EC6",
  \u{7d31}: "\u7EC2",
  \u{7d32}: "\u7EC1",
  \u{7d33}: "\u7EC5",
  \u{7d39}: "\u7ECD",
  \u{7d3a}: "\u7EC0",
  \u{7d3c}: "\u7ECB",
  \u{7d3f}: "\u7ED0",
  \u{7d40}: "\u7ECC",
  \u{7d42}: "\u7EC8",
  \u{7d43}: "\u5F26",
  \u{7d44}: "\u7EC4",
  \u{7d46}: "\u7ECA",
  \u{7d4e}: "\u7ED7",
  \u{7d50}: "\u7ED3",
  \u{7d55}: "\u7EDD",
  \u{7d5b}: "\u7EE6",
  \u{7d5d}: "\u7ED4",
  \u{7d5e}: "\u7EDE",
  \u{7d61}: "\u7EDC",
  \u{7d62}: "\u7EDA",
  \u{7d66}: "\u7ED9",
  \u{7d68}: "\u7ED2",
  \u{7d70}: "\u7ED6",
  \u{7d71}: "\u7EDF",
  \u{7d72}: "\u4E1D",
  \u{7d73}: "\u7EDB",
  \u{7d79}: "\u7EE2",
  \u{7d81}: "\u7ED1",
  \u{7d83}: "\u7EE1",
  \u{7d86}: "\u7EE0",
  \u{7d88}: "\u7EE8",
  \u{7d8f}: "\u7EE5",
  \u{7d91}: "\u6346",
  \u{7d93}: "\u7ECF",
  \u{7d9c}: "\u7EFC",
  \u{7d9e}: "\u7F0D",
  \u{7da0}: "\u7EFF",
  \u{7da2}: "\u7EF8",
  \u{7da3}: "\u7EFB",
  \u{7dab}: "\u7EBF",
  \u{7dac}: "\u7EF6",
  \u{7dad}: "\u7EF4",
  \u{7db0}: "\u7EFE",
  \u{7db1}: "\u7EB2",
  \u{7db2}: "\u7F51",
  \u{7db4}: "\u7F00",
  \u{7db5}: "\u5F69",
  \u{7db8}: "\u7EB6",
  \u{7db9}: "\u7EFA",
  \u{7dba}: "\u7EEE",
  \u{7dbb}: "\u7EFD",
  \u{7dbd}: "\u7EF0",
  \u{7dbe}: "\u7EEB",
  \u{7dbf}: "\u7EF5",
  \u{7dc4}: "\u7EF2",
  \u{7dc7}: "\u7F01",
  \u{7dca}: "\u7D27",
  \u{7dcb}: "\u7EEF",
  \u{7dd2}: "\u7EEA",
  \u{7dd4}: "\u7EF1",
  \u{7dd7}: "\u7F03",
  \u{7dd8}: "\u7F04",
  \u{7dd9}: "\u7F02",
  \u{7dda}: "\u7EBF",
  \u{7ddd}: "\u7F09",
  \u{7dde}: "\u7F0E",
  \u{7de0}: "\u7F14",
  \u{7de1}: "\u7F17",
  \u{7de3}: "\u7F18",
  \u{7de6}: "\u7F0C",
  \u{7de8}: "\u7F16",
  \u{7de9}: "\u7F13",
  \u{7dec}: "\u7F05",
  \u{7def}: "\u7EAC",
  \u{7df1}: "\u7F11",
  \u{7df2}: "\u7F08",
  \u{7df4}: "\u7EC3",
  \u{7df6}: "\u7F0F",
  \u{7df9}: "\u7F07",
  \u{7dfb}: "\u81F4",
  \u{7e08}: "\u8426",
  \u{7e09}: "\u7F19",
  \u{7e0a}: "\u7F22",
  \u{7e0b}: "\u7F12",
  \u{7e10}: "\u7EC9",
  \u{7e11}: "\u7F23",
  \u{7e15}: "\u7F0A",
  \u{7e17}: "\u7F1E",
  \u{7e1a}: "\u7EE6",
  \u{7e1b}: "\u7F1A",
  \u{7e1d}: "\u7F1C",
  \u{7e1e}: "\u7F1F",
  \u{7e1f}: "\u7F1B",
  \u{7e23}: "\u53BF",
  \u{7e2b}: "\u7F1D",
  \u{7e2d}: "\u7F21",
  \u{7e2e}: "\u7F29",
  \u{7e2f}: "\u6F14",
  \u{7e31}: "\u7EB5",
  \u{7e32}: "\u7F27",
  \u{7e33}: "\u7F1A",
  \u{7e34}: "\u7EA4",
  \u{7e35}: "\u7F26",
  \u{7e36}: "\u7D77",
  \u{7e37}: "\u7F15",
  \u{7e39}: "\u7F25",
  \u{7e3d}: "\u603B",
  \u{7e3e}: "\u7EE9",
  \u{7e43}: "\u7EF7",
  \u{7e45}: "\u7F2B",
  \u{7e46}: "\u7F2A",
  \u{7e48}: "\u8941",
  \u{7e52}: "\u7F2F",
  \u{7e54}: "\u7EC7",
  \u{7e55}: "\u7F2E",
  \u{7e59}: "\u7FFB",
  \u{7e5a}: "\u7F2D",
  \u{7e5e}: "\u7ED5",
  \u{7e61}: "\u7EE3",
  \u{7e62}: "\u7F0B",
  \u{7e69}: "\u7EF3",
  \u{7e6a}: "\u7ED8",
  \u{7e6b}: "\u7CFB",
  \u{7e6d}: "\u8327",
  \u{7e6f}: "\u7F33",
  \u{7e70}: "\u7F32",
  \u{7e73}: "\u7F34",
  \u{7e79}: "\u7ECE",
  \u{7e7c}: "\u7EE7",
  \u{7e7d}: "\u7F24",
  \u{7e7e}: "\u7F31",
  \u{7e88}: "\u7F2C",
  \u{7e8a}: "\u7EA9",
  \u{7e8c}: "\u7EED",
  \u{7e8d}: "\u7D2F",
  \u{7e8f}: "\u7F20",
  \u{7e93}: "\u7F28",
  \u{7e94}: "\u624D",
  \u{7e96}: "\u7EA4",
  \u{7e98}: "\u7F35",
  \u{7e9c}: "\u7F06",
  \u{7f3d}: "\u94B5",
  \u{7f3e}: "\u74F6",
  \u{7f48}: "\u575B",
  \u{7f4c}: "\u7F42",
  \u{7f66}: "\u7F58",
  \u{7f70}: "\u7F5A",
  \u{7f75}: "\u9A82",
  \u{7f77}: "\u7F62",
  \u{7f85}: "\u7F57",
  \u{7f86}: "\u7F74",
  \u{7f88}: "\u7F81",
  \u{7f8b}: "\u8288",
  \u{7fa5}: "\u7F9F",
  \u{7fa8}: "\u7FA1",
  \u{7fa9}: "\u4E49",
  \u{7fb6}: "\u81BB",
  \u{7fd2}: "\u4E60",
  \u{7fec}: "\u7FDA",
  \u{7ff9}: "\u7FD8",
  \u{8011}: "\u7AEF",
  \u{8021}: "\u52A9",
  \u{8024}: "\u85C9",
  \u{802c}: "\u8027",
  \u{802e}: "\u8022",
  \u{8056}: "\u5723",
  \u{805e}: "\u95FB",
  \u{806f}: "\u8054",
  \u{8070}: "\u806A",
  \u{8072}: "\u58F0",
  \u{8073}: "\u8038",
  \u{8075}: "\u8069",
  \u{8076}: "\u8042",
  \u{8077}: "\u804C",
  \u{8079}: "\u804D",
  \u{807d}: "\u542C",
  \u{807e}: "\u804B",
  \u{8085}: "\u8083",
  \u{808f}: "\u64CD",
  \u{8090}: "\u80F3",
  \u{80c7}: "\u80BA",
  \u{80ca}: "\u6710",
  \u{8105}: "\u80C1",
  \u{8108}: "\u8109",
  \u{811b}: "\u80EB",
  \u{8123}: "\u5507",
  \u{8129}: "\u4FEE",
  \u{812b}: "\u8131",
  \u{8139}: "\u80C0",
  \u{814e}: "\u80BE",
  \u{8156}: "\u80E8",
  \u{8161}: "\u8136",
  \u{8166}: "\u8111",
  \u{816b}: "\u80BF",
  \u{8173}: "\u811A",
  \u{8178}: "\u80A0",
  \u{8183}: "\u817D",
  \u{8186}: "\u55C9",
  \u{8195}: "\u8158",
  \u{819a}: "\u80A4",
  \u{819e}: "\u43DD",
  \u{81a0}: "\u80F6",
  \u{81a9}: "\u817B",
  \u{81bd}: "\u80C6",
  \u{81be}: "\u810D",
  \u{81bf}: "\u8113",
  \u{81c9}: "\u8138",
  \u{81cd}: "\u8110",
  \u{81cf}: "\u8191",
  \u{81d5}: "\u8198",
  \u{81d8}: "\u814A",
  \u{81d9}: "\u80ED",
  \u{81da}: "\u80EA",
  \u{81df}: "\u810F",
  \u{81e0}: "\u8114",
  \u{81e2}: "\u81DC",
  \u{81e5}: "\u5367",
  \u{81e8}: "\u4E34",
  \u{81fa}: "\u53F0",
  \u{8207}: "\u4E0E",
  \u{8208}: "\u5174",
  \u{8209}: "\u4E3E",
  \u{820a}: "\u65E7",
  \u{820b}: "\u8845",
  \u{8216}: "\u94FA",
  \u{8259}: "\u8231",
  \u{8263}: "\u6A79",
  \u{8264}: "\u8223",
  \u{8266}: "\u8230",
  \u{826b}: "\u823B",
  \u{8271}: "\u8270",
  \u{8277}: "\u8273",
  \u{8278}: "\u8279",
  \u{82bb}: "\u520D",
  \u{82e7}: "\u82CE",
  \u{82fa}: "\u8393",
  \u{830d}: "\u82DF",
  \u{8332}: "\u5179",
  \u{8345}: "\u7B54",
  \u{834a}: "\u8346",
  \u{8373}: "\u8C46",
  \u{838a}: "\u5E84",
  \u{8396}: "\u830E",
  \u{83a2}: "\u835A",
  \u{83a7}: "\u82CB",
  \u{83eb}: "\u5807",
  \u{83ef}: "\u534E",
  \u{83f4}: "\u5EB5",
  \u{8407}: "\u82CC",
  \u{840a}: "\u83B1",
  \u{842c}: "\u4E07",
  \u{8435}: "\u83B4",
  \u{8449}: "\u53F6",
  \u{8452}: "\u836D",
  \u{8457}: "\u7740",
  \u{8464}: "\u836E",
  \u{8466}: "\u82C7",
  \u{846f}: "\u836F",
  \u{8477}: "\u8364",
  \u{8490}: "\u641C",
  \u{8494}: "\u83B3",
  \u{849e}: "\u8385",
  \u{84bc}: "\u82CD",
  \u{84c0}: "\u836A",
  \u{84c6}: "\u5E2D",
  \u{84cb}: "\u76D6",
  \u{84ee}: "\u83B2",
  \u{84ef}: "\u82C1",
  \u{84f4}: "\u83BC",
  \u{84fd}: "\u835C",
  \u{8506}: "\u83F1",
  \u{8514}: "\u535C",
  \u{851e}: "\u848C",
  \u{8523}: "\u848B",
  \u{8525}: "\u8471",
  \u{8526}: "\u8311",
  \u{852d}: "\u836B",
  \u{8541}: "\u8368",
  \u{8546}: "\u8487",
  \u{854e}: "\u835E",
  \u{8552}: "\u836C",
  \u{8555}: "\u83B8",
  \u{8558}: "\u835B",
  \u{8562}: "\u8489",
  \u{8569}: "\u8361",
  \u{856a}: "\u829C",
  \u{856d}: "\u8427",
  \u{8577}: "\u84E3",
  \u{8588}: "\u835F",
  \u{858a}: "\u84DF",
  \u{858c}: "\u8297",
  \u{8591}: "\u59DC",
  \u{8594}: "\u8537",
  \u{8599}: "\u5243",
  \u{859f}: "\u83B6",
  \u{85a6}: "\u8350",
  \u{85a9}: "\u8428",
  \u{85ba}: "\u8360",
  \u{85cd}: "\u84DD",
  \u{85ce}: "\u8369",
  \u{85dd}: "\u827A",
  \u{85e5}: "\u836F",
  \u{85ea}: "\u85AE",
  \u{85ed}: "\u44D6",
  \u{85f6}: "\u82C8",
  \u{85f7}: "\u85AF",
  \u{85f9}: "\u853C",
  \u{85fa}: "\u853A",
  \u{8600}: "\u841A",
  \u{8604}: "\u8572",
  \u{8606}: "\u82A6",
  \u{8607}: "\u82CF",
  \u{860a}: "\u8574",
  \u{860b}: "\u82F9",
  \u{8617}: "\u8616",
  \u{861a}: "\u85D3",
  \u{861e}: "\u8539",
  \u{8622}: "\u830F",
  \u{862d}: "\u5170",
  \u{863a}: "\u84E0",
  \u{863f}: "\u841D",
  \u{8655}: "\u5904",
  \u{8656}: "\u547C",
  \u{865b}: "\u865A",
  \u{865c}: "\u864F",
  \u{865f}: "\u53F7",
  \u{8667}: "\u4E8F",
  \u{866f}: "\u866C",
  \u{86fa}: "\u86F1",
  \u{86fb}: "\u8715",
  \u{8706}: "\u86AC",
  \u{873a}: "\u9713",
  \u{8755}: "\u8680",
  \u{875f}: "\u732C",
  \u{8766}: "\u867E",
  \u{8768}: "\u8671",
  \u{8778}: "\u8717",
  \u{8784}: "\u86F3",
  \u{879e}: "\u8682",
  \u{87a2}: "\u8424",
  \u{87bb}: "\u877C",
  \u{87c4}: "\u86F0",
  \u{87c8}: "\u8748",
  \u{87ce}: "\u87A8",
  \u{87e3}: "\u866E",
  \u{87ec}: "\u8749",
  \u{87ef}: "\u86F2",
  \u{87f2}: "\u866B",
  \u{87f6}: "\u86CF",
  \u{87fa}: "\u87EE",
  \u{87fb}: "\u8681",
  \u{8805}: "\u8747",
  \u{8806}: "\u867F",
  \u{880d}: "\u874E",
  \u{8810}: "\u86F4",
  \u{8811}: "\u877E",
  \u{8814}: "\u869D",
  \u{881f}: "\u8721",
  \u{8823}: "\u86CE",
  \u{8828}: "\u87CF",
  \u{8831}: "\u86CA",
  \u{8836}: "\u8695",
  \u{8837}: "\u883C",
  \u{883b}: "\u86EE",
  \u{8846}: "\u4F17",
  \u{884a}: "\u8511",
  \u{8852}: "\u70AB",
  \u{8853}: "\u672F",
  \u{885a}: "\u80E1",
  \u{885b}: "\u536B",
  \u{885d}: "\u51B2",
  \u{8879}: "\u53EA",
  \u{889e}: "\u886E",
  \u{88aa}: "\u795B",
  \u{88ca}: "\u8885",
  \u{88cf}: "\u91CC",
  \u{88dc}: "\u8865",
  \u{88dd}: "\u88C5",
  \u{88e1}: "\u91CC",
  \u{88fd}: "\u5236",
  \u{8907}: "\u590D",
  \u{890e}: "\u8896",
  \u{8932}: "\u88E4",
  \u{8933}: "\u88E2",
  \u{8938}: "\u891B",
  \u{893b}: "\u4EB5",
  \u{8949}: "\u88E5",
  \u{8956}: "\u8884",
  \u{895d}: "\u88E3",
  \u{8960}: "\u88C6",
  \u{8964}: "\u8934",
  \u{896a}: "\u889C",
  \u{896c}: "\u6446",
  \u{896f}: "\u886C",
  \u{8972}: "\u88AD",
  \u{897e}: "\u897F",
  \u{8988}: "\u6838",
  \u{898b}: "\u89C1",
  \u{898e}: "\u89C3",
  \u{898f}: "\u89C4",
  \u{8993}: "\u89C5",
  \u{8996}: "\u89C6",
  \u{8998}: "\u89C7",
  \u{899c}: "\u773A",
  \u{89a1}: "\u89CB",
  \u{89a6}: "\u89CE",
  \u{89aa}: "\u4EB2",
  \u{89ac}: "\u89CA",
  \u{89af}: "\u89CF",
  \u{89b2}: "\u89D0",
  \u{89b7}: "\u89D1",
  \u{89ba}: "\u89C9",
  \u{89bd}: "\u89C8",
  \u{89bf}: "\u89CC",
  \u{89c0}: "\u89C2",
  \u{89d4}: "\u7B4B",
  \u{89dd}: "\u62B5",
  \u{89f4}: "\u89DE",
  \u{89f6}: "\u89EF",
  \u{89f8}: "\u89E6",
  \u{8a02}: "\u8BA2",
  \u{8a03}: "\u8BA3",
  \u{8a08}: "\u8BA1",
  \u{8a0a}: "\u8BAF",
  \u{8a0c}: "\u8BA7",
  \u{8a0e}: "\u8BA8",
  \u{8a10}: "\u8BA6",
  \u{8a13}: "\u8BAD",
  \u{8a15}: "\u8BAA",
  \u{8a16}: "\u8BAB",
  \u{8a17}: "\u6258",
  \u{8a18}: "\u8BB0",
  \u{8a1b}: "\u8BB9",
  \u{8a1d}: "\u8BB6",
  \u{8a1f}: "\u8BBC",
  \u{8a22}: "\u6B23",
  \u{8a23}: "\u8BC0",
  \u{8a25}: "\u8BB7",
  \u{8a29}: "\u8BBB",
  \u{8a2a}: "\u8BBF",
  \u{8a2d}: "\u8BBE",
  \u{8a31}: "\u8BB8",
  \u{8a34}: "\u8BC9",
  \u{8a36}: "\u8BC3",
  \u{8a3a}: "\u8BCA",
  \u{8a3b}: "\u6CE8",
  \u{8a3c}: "\u8BC1",
  \u{8a41}: "\u8BC2",
  \u{8a46}: "\u8BCB",
  \u{8a4e}: "\u8BB5",
  \u{8a50}: "\u8BC8",
  \u{8a52}: "\u8BD2",
  \u{8a54}: "\u8BCF",
  \u{8a55}: "\u8BC4",
  \u{8a57}: "\u8BC7",
  \u{8a58}: "\u8BCE",
  \u{8a5b}: "\u8BC5",
  \u{8a5e}: "\u8BCD",
  \u{8a60}: "\u548F",
  \u{8a61}: "\u8BE9",
  \u{8a62}: "\u8BE2",
  \u{8a63}: "\u8BE3",
  \u{8a66}: "\u8BD5",
  \u{8a69}: "\u8BD7",
  \u{8a6b}: "\u8BE7",
  \u{8a6c}: "\u8BDF",
  \u{8a6d}: "\u8BE1",
  \u{8a6e}: "\u8BE0",
  \u{8a70}: "\u8BD8",
  \u{8a71}: "\u8BDD",
  \u{8a72}: "\u8BE5",
  \u{8a73}: "\u8BE6",
  \u{8a75}: "\u8BDC",
  \u{8a76}: "\u916C",
  \u{8a7b}: "\u54AF",
  \u{8a7c}: "\u8BD9",
  \u{8a7f}: "\u8BD6",
  \u{8a84}: "\u8BD4",
  \u{8a85}: "\u8BDB",
  \u{8a86}: "\u8BD3",
  \u{8a87}: "\u5938",
  \u{8a8c}: "\u5FD7",
  \u{8a8d}: "\u8BA4",
  \u{8a91}: "\u8BF3",
  \u{8a92}: "\u8BF6",
  \u{8a95}: "\u8BDE",
  \u{8a98}: "\u8BF1",
  \u{8a9a}: "\u8BEE",
  \u{8a9e}: "\u8BED",
  \u{8aa0}: "\u8BDA",
  \u{8aa1}: "\u8BEB",
  \u{8aa3}: "\u8BEC",
  \u{8aa4}: "\u8BEF",
  \u{8aa5}: "\u8BF0",
  \u{8aa6}: "\u8BF5",
  \u{8aa8}: "\u8BF2",
  \u{8aaa}: "\u8BF4",
  \u{8aac}: "\u8BF4",
  \u{8ab0}: "\u8C01",
  \u{8ab2}: "\u8BFE",
  \u{8ab6}: "\u8C07",
  \u{8ab9}: "\u8BFD",
  \u{8abc}: "\u8C0A",
  \u{8abf}: "\u8C03",
  \u{8ac2}: "\u8C04",
  \u{8ac4}: "\u8C06",
  \u{8ac7}: "\u8C08",
  \u{8ac9}: "\u8BFF",
  \u{8acb}: "\u8BF7",
  \u{8acd}: "\u8BE4",
  \u{8acf}: "\u8BF9",
  \u{8ad1}: "\u8BFC",
  \u{8ad2}: "\u8C05",
  \u{8ad6}: "\u8BBA",
  \u{8ad7}: "\u8C02",
  \u{8adb}: "\u8C00",
  \u{8adc}: "\u8C0D",
  \u{8add}: "\u8C1E",
  \u{8ade}: "\u8C1D",
  \u{8ae0}: "\u55A7",
  \u{8ae2}: "\u8BE8",
  \u{8ae4}: "\u8C14",
  \u{8ae6}: "\u8C1B",
  \u{8ae7}: "\u8C10",
  \u{8aeb}: "\u8C0F",
  \u{8aed}: "\u8C15",
  \u{8aee}: "\u8C18",
  \u{8af1}: "\u8BB3",
  \u{8af3}: "\u8C19",
  \u{8af6}: "\u8C0C",
  \u{8af7}: "\u8BBD",
  \u{8af8}: "\u8BF8",
  \u{8afa}: "\u8C1A",
  \u{8afc}: "\u8C16",
  \u{8afe}: "\u8BFA",
  \u{8b00}: "\u8C0B",
  \u{8b01}: "\u8C12",
  \u{8b02}: "\u8C13",
  \u{8b04}: "\u8A8A",
  \u{8b05}: "\u8BCC",
  \u{8b0a}: "\u8C0E",
  \u{8b0e}: "\u8C1C",
  \u{8b10}: "\u8C27",
  \u{8b14}: "\u8C11",
  \u{8b16}: "\u8C21",
  \u{8b17}: "\u8C24",
  \u{8b19}: "\u8C26",
  \u{8b1a}: "\u8C25",
  \u{8b1b}: "\u8BB2",
  \u{8b1d}: "\u8C22",
  \u{8b20}: "\u8C23",
  \u{8b28}: "\u8C1F",
  \u{8b2b}: "\u8C2A",
  \u{8b2c}: "\u8C2C",
  \u{8b33}: "\u8BB4",
  \u{8b39}: "\u8C28",
  \u{8b3c}: "\u547C",
  \u{8b3e}: "\u8C29",
  \u{8b41}: "\u54D7",
  \u{8b46}: "\u563B",
  \u{8b49}: "\u8BC1",
  \u{8b4e}: "\u8C32",
  \u{8b4f}: "\u8BA5",
  \u{8b54}: "\u64B0",
  \u{8b56}: "\u8C2E",
  \u{8b58}: "\u8BC6",
  \u{8b59}: "\u8C2F",
  \u{8b5a}: "\u8C2D",
  \u{8b5c}: "\u8C31",
  \u{8b5f}: "\u566A",
  \u{8b6b}: "\u8C35",
  \u{8b6d}: "\u6BC1",
  \u{8b6f}: "\u8BD1",
  \u{8b70}: "\u8BAE",
  \u{8b74}: "\u8C34",
  \u{8b77}: "\u62A4",
  \u{8b7d}: "\u8A89",
  \u{8b7e}: "\u8C2B",
  \u{8b80}: "\u8BFB",
  \u{8b85}: "\u8C09",
  \u{8b8a}: "\u53D8",
  \u{8b8c}: "\u5BB4",
  \u{8b8e}: "\u96E0",
  \u{8b92}: "\u8C17",
  \u{8b93}: "\u8BA9",
  \u{8b95}: "\u8C30",
  \u{8b96}: "\u8C36",
  \u{8b9a}: "\u8D5E",
  \u{8b9c}: "\u8C20",
  \u{8b9e}: "\u8C33",
  \u{8c3f}: "\u6EAA",
  \u{8c48}: "\u5C82",
  \u{8c4e}: "\u7AD6",
  \u{8c50}: "\u4E30",
  \u{8c54}: "\u8273",
  \u{8c56}: "\u4E8D",
  \u{8c6c}: "\u732A",
  \u{8c76}: "\u8C6E",
  \u{8c8d}: "\u72F8",
  \u{8c93}: "\u732B",
  \u{8c9d}: "\u8D1D",
  \u{8c9e}: "\u8D1E",
  \u{8ca0}: "\u8D1F",
  \u{8ca1}: "\u8D22",
  \u{8ca2}: "\u8D21",
  \u{8ca7}: "\u8D2B",
  \u{8ca8}: "\u8D27",
  \u{8ca9}: "\u8D29",
  \u{8caa}: "\u8D2A",
  \u{8cab}: "\u8D2F",
  \u{8cac}: "\u8D23",
  \u{8caf}: "\u8D2E",
  \u{8cb0}: "\u8D33",
  \u{8cb2}: "\u8D40",
  \u{8cb3}: "\u8D30",
  \u{8cb4}: "\u8D35",
  \u{8cb6}: "\u8D2C",
  \u{8cb7}: "\u4E70",
  \u{8cb8}: "\u8D37",
  \u{8cba}: "\u8D36",
  \u{8cbb}: "\u8D39",
  \u{8cbc}: "\u8D34",
  \u{8cbd}: "\u8D3B",
  \u{8cbf}: "\u8D38",
  \u{8cc0}: "\u8D3A",
  \u{8cc1}: "\u8D32",
  \u{8cc2}: "\u8D42",
  \u{8cc3}: "\u8D41",
  \u{8cc4}: "\u8D3F",
  \u{8cc5}: "\u8D45",
  \u{8cc7}: "\u8D44",
  \u{8cc8}: "\u8D3E",
  \u{8cca}: "\u8D3C",
  \u{8cd1}: "\u8D48",
  \u{8cd2}: "\u8D4A",
  \u{8cd3}: "\u5BBE",
  \u{8cd5}: "\u8D47",
  \u{8cd9}: "\u8D52",
  \u{8cda}: "\u8D49",
  \u{8cdc}: "\u8D50",
  \u{8cde}: "\u8D4F",
  \u{8ce0}: "\u8D54",
  \u{8ce1}: "\u8D53",
  \u{8ce2}: "\u8D24",
  \u{8ce3}: "\u5356",
  \u{8ce4}: "\u8D31",
  \u{8ce6}: "\u8D4B",
  \u{8ce7}: "\u8D55",
  \u{8cea}: "\u8D28",
  \u{8cec}: "\u8D26",
  \u{8ced}: "\u8D4C",
  \u{8cf4}: "\u8D56",
  \u{8cf5}: "\u8D57",
  \u{8cf8}: "\u5269",
  \u{8cfa}: "\u8D5A",
  \u{8cfb}: "\u8D59",
  \u{8cfc}: "\u8D2D",
  \u{8cfd}: "\u8D5B",
  \u{8cfe}: "\u8D5C",
  \u{8d04}: "\u8D3D",
  \u{8d05}: "\u8D58",
  \u{8d08}: "\u8D60",
  \u{8d0a}: "\u8D5E",
  \u{8d0b}: "\u8D5D",
  \u{8d0d}: "\u8D61",
  \u{8d0f}: "\u8D62",
  \u{8d10}: "\u8D46",
  \u{8d13}: "\u8D43",
  \u{8d16}: "\u8D4E",
  \u{8d1b}: "\u8D63",
  \u{8d95}: "\u8D76",
  \u{8d99}: "\u8D75",
  \u{8da8}: "\u8D8B",
  \u{8db2}: "\u8DB1",
  \u{8de1}: "\u8FF9",
  \u{8dfc}: "\u5C40",
  \u{8e10}: "\u8DF5",
  \u{8e21}: "\u8737",
  \u{8e2b}: "\u78B0",
  \u{8e30}: "\u903E",
  \u{8e34}: "\u8E0A",
  \u{8e4c}: "\u8DC4",
  \u{8e55}: "\u8DF8",
  \u{8e5f}: "\u8FF9",
  \u{8e60}: "\u8DD6",
  \u{8e63}: "\u8E52",
  \u{8e64}: "\u8E2A",
  \u{8e67}: "\u7CDF",
  \u{8e7a}: "\u8DF7",
  \u{8e89}: "\u8DB8",
  \u{8e8a}: "\u8E0C",
  \u{8e8b}: "\u8DFB",
  \u{8e8d}: "\u8DC3",
  \u{8e91}: "\u8E2F",
  \u{8e92}: "\u8DDE",
  \u{8e93}: "\u8E2C",
  \u{8e95}: "\u8E70",
  \u{8e9a}: "\u8DF9",
  \u{8ea1}: "\u8E51",
  \u{8ea5}: "\u8E7F",
  \u{8ea6}: "\u8E9C",
  \u{8eaa}: "\u8E8F",
  \u{8ec0}: "\u8EAF",
  \u{8eca}: "\u8F66",
  \u{8ecb}: "\u8F67",
  \u{8ecc}: "\u8F68",
  \u{8ecd}: "\u519B",
  \u{8ed2}: "\u8F69",
  \u{8ed4}: "\u8F6B",
  \u{8edb}: "\u8F6D",
  \u{8edf}: "\u8F6F",
  \u{8ee4}: "\u8F77",
  \u{8eeb}: "\u8F78",
  \u{8ef2}: "\u8F71",
  \u{8ef8}: "\u8F74",
  \u{8ef9}: "\u8F75",
  \u{8efa}: "\u8F7A",
  \u{8efb}: "\u8F72",
  \u{8efc}: "\u8F76",
  \u{8efe}: "\u8F7C",
  \u{8f03}: "\u8F83",
  \u{8f05}: "\u8F82",
  \u{8f07}: "\u8F81",
  \u{8f09}: "\u8F7D",
  \u{8f0a}: "\u8F7E",
  \u{8f12}: "\u8F84",
  \u{8f13}: "\u633D",
  \u{8f14}: "\u8F85",
  \u{8f15}: "\u8F7B",
  \u{8f1b}: "\u8F86",
  \u{8f1c}: "\u8F8E",
  \u{8f1d}: "\u8F89",
  \u{8f1e}: "\u8F8B",
  \u{8f1f}: "\u8F8D",
  \u{8f25}: "\u8F8A",
  \u{8f26}: "\u8F87",
  \u{8f29}: "\u8F88",
  \u{8f2a}: "\u8F6E",
  \u{8f2f}: "\u8F91",
  \u{8f33}: "\u8F8F",
  \u{8f38}: "\u8F93",
  \u{8f3b}: "\u8F90",
  \u{8f3e}: "\u8F97",
  \u{8f3f}: "\u8206",
  \u{8f42}: "\u6BC2",
  \u{8f44}: "\u8F96",
  \u{8f45}: "\u8F95",
  \u{8f46}: "\u8F98",
  \u{8f49}: "\u8F6C",
  \u{8f4d}: "\u8F99",
  \u{8f4e}: "\u8F7F",
  \u{8f54}: "\u8F9A",
  \u{8f5f}: "\u8F70",
  \u{8f61}: "\u8F94",
  \u{8f62}: "\u8F79",
  \u{8f64}: "\u8F73",
  \u{8fa6}: "\u529E",
  \u{8fad}: "\u8F9E",
  \u{8fae}: "\u8FAB",
  \u{8faf}: "\u8FA9",
  \u{8fb2}: "\u519C",
  \u{8fc6}: "\u8FE4",
  \u{8ff4}: "\u56DE",
  \u{8ffa}: "\u4E43",
  \u{9015}: "\u8FF3",
  \u{9019}: "\u8FD9",
  \u{9023}: "\u8FDE",
  \u{9031}: "\u5468",
  \u{9032}: "\u8FDB",
  \u{904a}: "\u6E38",
  \u{904b}: "\u8FD0",
  \u{904e}: "\u8FC7",
  \u{9054}: "\u8FBE",
  \u{9055}: "\u8FDD",
  \u{9059}: "\u9065",
  \u{905c}: "\u900A",
  \u{905e}: "\u9012",
  \u{9060}: "\u8FDC",
  \u{9069}: "\u9002",
  \u{9072}: "\u8FDF",
  \u{9077}: "\u8FC1",
  \u{9078}: "\u9009",
  \u{907a}: "\u9057",
  \u{907c}: "\u8FBD",
  \u{9081}: "\u8FC8",
  \u{9084}: "\u8FD8",
  \u{9087}: "\u8FE9",
  \u{908a}: "\u8FB9",
  \u{908f}: "\u903B",
  \u{9090}: "\u9026",
  \u{90df}: "\u90CF",
  \u{90f5}: "\u90AE",
  \u{9106}: "\u90D3",
  \u{9109}: "\u4E61",
  \u{9112}: "\u90B9",
  \u{9114}: "\u90AC",
  \u{9116}: "\u90E7",
  \u{9127}: "\u9093",
  \u{912d}: "\u90D1",
  \u{9130}: "\u90BB",
  \u{9132}: "\u90F8",
  \u{9134}: "\u90BA",
  \u{9136}: "\u90D0",
  \u{913a}: "\u909D",
  \u{9148}: "\u90E6",
  \u{9156}: "\u9E29",
  \u{9183}: "\u814C",
  \u{9186}: "\u76CF",
  \u{919c}: "\u4E11",
  \u{919e}: "\u915D",
  \u{91ab}: "\u533B",
  \u{91ac}: "\u9171",
  \u{91b1}: "\u53D1",
  \u{91bc}: "\u5BB4",
  \u{91c0}: "\u917F",
  \u{91c1}: "\u8845",
  \u{91c3}: "\u917E",
  \u{91c5}: "\u917D",
  \u{91c6}: "\u91C7",
  \u{91cb}: "\u91CA",
  \u{91d0}: "\u5398",
  \u{91d3}: "\u9486",
  \u{91d4}: "\u9487",
  \u{91d5}: "\u948C",
  \u{91d7}: "\u948A",
  \u{91d8}: "\u9489",
  \u{91d9}: "\u948B",
  \u{91dd}: "\u9488",
  \u{91e3}: "\u9493",
  \u{91e4}: "\u9490",
  \u{91e6}: "\u6263",
  \u{91e7}: "\u948F",
  \u{91e9}: "\u9492",
  \u{91f5}: "\u9497",
  \u{91f7}: "\u948D",
  \u{91f9}: "\u9495",
  \u{91fa}: "\u948E",
  \u{91fe}: "\u497A",
  \u{9200}: "\u94AF",
  \u{9201}: "\u94AB",
  \u{9203}: "\u9498",
  \u{9204}: "\u94AD",
  \u{9208}: "\u949A",
  \u{9209}: "\u94A0",
  \u{920d}: "\u949D",
  \u{9210}: "\u94A4",
  \u{9211}: "\u94A3",
  \u{9214}: "\u949E",
  \u{9215}: "\u94AE",
  \u{921e}: "\u94A7",
  \u{9223}: "\u9499",
  \u{9225}: "\u94AC",
  \u{9226}: "\u949B",
  \u{9227}: "\u94AA",
  \u{922e}: "\u94CC",
  \u{9230}: "\u94C8",
  \u{9233}: "\u94B6",
  \u{9234}: "\u94C3",
  \u{9237}: "\u94B4",
  \u{9238}: "\u94B9",
  \u{9239}: "\u94CD",
  \u{923a}: "\u94B0",
  \u{923d}: "\u94B8",
  \u{923e}: "\u94C0",
  \u{923f}: "\u94BF",
  \u{9240}: "\u94BE",
  \u{9245}: "\u949C",
  \u{9246}: "\u94BB",
  \u{9248}: "\u94CA",
  \u{9249}: "\u94C9",
  \u{924b}: "\u5228",
  \u{924d}: "\u94CB",
  \u{9251}: "\u94C2",
  \u{9255}: "\u94B7",
  \u{9257}: "\u94B3",
  \u{925a}: "\u94C6",
  \u{925b}: "\u94C5",
  \u{925e}: "\u94BA",
  \u{9262}: "\u94B5",
  \u{9264}: "\u94A9",
  \u{9266}: "\u94B2",
  \u{926c}: "\u94BC",
  \u{926d}: "\u94BD",
  \u{9276}: "\u94CF",
  \u{9278}: "\u94F0",
  \u{927a}: "\u94D2",
  \u{927b}: "\u94EC",
  \u{927f}: "\u94EA",
  \u{9280}: "\u94F6",
  \u{9283}: "\u94F3",
  \u{9285}: "\u94DC",
  \u{9291}: "\u94E3",
  \u{9293}: "\u94E8",
  \u{9296}: "\u94E2",
  \u{9298}: "\u94ED",
  \u{929a}: "\u94EB",
  \u{929c}: "\u8854",
  \u{92a0}: "\u94D1",
  \u{92a3}: "\u94F7",
  \u{92a5}: "\u94F1",
  \u{92a6}: "\u94DF",
  \u{92a8}: "\u94F5",
  \u{92a9}: "\u94E5",
  \u{92aa}: "\u94D5",
  \u{92ab}: "\u94EF",
  \u{92ac}: "\u94D0",
  \u{92b1}: "\u94DE",
  \u{92b2}: "\u710A",
  \u{92b3}: "\u9510",
  \u{92b7}: "\u9500",
  \u{92b9}: "\u9508",
  \u{92bb}: "\u9511",
  \u{92bc}: "\u9509",
  \u{92c1}: "\u94DD",
  \u{92c3}: "\u9512",
  \u{92c5}: "\u950C",
  \u{92c7}: "\u94A1",
  \u{92cc}: "\u94E4",
  \u{92cf}: "\u94D7",
  \u{92d2}: "\u950B",
  \u{92dd}: "\u950A",
  \u{92df}: "\u9513",
  \u{92e3}: "\u94D8",
  \u{92e4}: "\u9504",
  \u{92e5}: "\u9503",
  \u{92e6}: "\u9514",
  \u{92e8}: "\u9507",
  \u{92e9}: "\u94D3",
  \u{92ea}: "\u94FA",
  \u{92ee}: "\u94D6",
  \u{92ef}: "\u9506",
  \u{92f0}: "\u9502",
  \u{92f1}: "\u94FD",
  \u{92f6}: "\u950D",
  \u{92f8}: "\u952F",
  \u{92fb}: "\u9274",
  \u{92fc}: "\u94A2",
  \u{9301}: "\u951E",
  \u{9304}: "\u5F55",
  \u{9306}: "\u9516",
  \u{9307}: "\u952B",
  \u{9308}: "\u9529",
  \u{9310}: "\u9525",
  \u{9312}: "\u9515",
  \u{9315}: "\u951F",
  \u{9318}: "\u9524",
  \u{9319}: "\u9531",
  \u{931a}: "\u94EE",
  \u{931b}: "\u951B",
  \u{931f}: "\u952C",
  \u{9320}: "\u952D",
  \u{9322}: "\u94B1",
  \u{9326}: "\u9526",
  \u{9328}: "\u951A",
  \u{932b}: "\u9521",
  \u{932e}: "\u9522",
  \u{932f}: "\u9519",
  \u{9333}: "\u9530",
  \u{9336}: "\u8868",
  \u{9338}: "\u94FC",
  \u{9340}: "\u951D",
  \u{9341}: "\u9528",
  \u{9343}: "\u952A",
  \u{9346}: "\u9494",
  \u{9347}: "\u9534",
  \u{934a}: "\u70BC",
  \u{934b}: "\u9505",
  \u{934d}: "\u9540",
  \u{9354}: "\u9537",
  \u{9358}: "\u94E1",
  \u{935a}: "\u9496",
  \u{935b}: "\u953B",
  \u{9364}: "\u9538",
  \u{9365}: "\u9532",
  \u{9369}: "\u9518",
  \u{936c}: "\u9539",
  \u{9370}: "\u953E",
  \u{9375}: "\u952E",
  \u{9376}: "\u9536",
  \u{937a}: "\u9517",
  \u{937c}: "\u9488",
  \u{937e}: "\u949F",
  \u{9382}: "\u9541",
  \u{9384}: "\u953F",
  \u{9387}: "\u9545",
  \u{938a}: "\u9551",
  \u{938c}: "\u9570",
  \u{9394}: "\u9555",
  \u{9396}: "\u9501",
  \u{9397}: "\u67AA",
  \u{9398}: "\u9549",
  \u{939a}: "\u9524",
  \u{93a1}: "\u9543",
  \u{93a2}: "\u94A8",
  \u{93a3}: "\u84E5",
  \u{93a6}: "\u954F",
  \u{93a7}: "\u94E0",
  \u{93a9}: "\u94E9",
  \u{93aa}: "\u953C",
  \u{93ac}: "\u9550",
  \u{93ae}: "\u9547",
  \u{93b0}: "\u9552",
  \u{93b3}: "\u954D",
  \u{93b5}: "\u9553",
  \u{93bf}: "\u954E",
  \u{93c3}: "\u955E",
  \u{93c7}: "\u955F",
  \u{93c8}: "\u94FE",
  \u{93cc}: "\u9546",
  \u{93cd}: "\u9559",
  \u{93d1}: "\u955D",
  \u{93d7}: "\u94FF",
  \u{93d8}: "\u9535",
  \u{93dc}: "\u9557",
  \u{93dd}: "\u9558",
  \u{93de}: "\u955B",
  \u{93df}: "\u94F2",
  \u{93e1}: "\u955C",
  \u{93e2}: "\u9556",
  \u{93e4}: "\u9542",
  \u{93e8}: "\u933E",
  \u{93f0}: "\u955A",
  \u{93f5}: "\u94E7",
  \u{93f7}: "\u9564",
  \u{93f9}: "\u956A",
  \u{93fa}: "\u497D",
  \u{93fd}: "\u9508",
  \u{9403}: "\u94D9",
  \u{9409}: "\u94E3",
  \u{940b}: "\u94F4",
  \u{9410}: "\u9563",
  \u{9412}: "\u94F9",
  \u{9413}: "\u9566",
  \u{9414}: "\u9561",
  \u{9418}: "\u949F",
  \u{9419}: "\u956B",
  \u{941d}: "\u9562",
  \u{9420}: "\u9568",
  \u{9425}: "\u4985",
  \u{9426}: "\u950E",
  \u{9427}: "\u950F",
  \u{9428}: "\u9544",
  \u{942b}: "\u954C",
  \u{942e}: "\u9570",
  \u{942f}: "\u4983",
  \u{9432}: "\u956F",
  \u{9433}: "\u956D",
  \u{9435}: "\u94C1",
  \u{9436}: "\u956E",
  \u{9438}: "\u94CE",
  \u{943a}: "\u94DB",
  \u{943f}: "\u9571",
  \u{9444}: "\u94F8",
  \u{944a}: "\u956C",
  \u{944c}: "\u9554",
  \u{9451}: "\u9274",
  \u{9452}: "\u9274",
  \u{9454}: "\u9572",
  \u{9455}: "\u9527",
  \u{945e}: "\u9574",
  \u{9460}: "\u94C4",
  \u{9463}: "\u9573",
  \u{9464}: "\u5228",
  \u{9465}: "\u9565",
  \u{946a}: "\u7089",
  \u{946d}: "\u9567",
  \u{9470}: "\u94A5",
  \u{9472}: "\u9576",
  \u{9475}: "\u7F50",
  \u{9477}: "\u954A",
  \u{9479}: "\u9569",
  \u{947c}: "\u9523",
  \u{947d}: "\u94BB",
  \u{947e}: "\u92AE",
  \u{947f}: "\u51FF",
  \u{9481}: "\u4986",
  \u{9482}: "\u954B",
  \u{9577}: "\u957F",
  \u{9580}: "\u95E8",
  \u{9582}: "\u95E9",
  \u{9583}: "\u95EA",
  \u{9586}: "\u95EB",
  \u{9589}: "\u95ED",
  \u{958b}: "\u5F00",
  \u{958c}: "\u95F6",
  \u{958e}: "\u95F3",
  \u{958f}: "\u95F0",
  \u{9591}: "\u95F2",
  \u{9592}: "\u95F2",
  \u{9593}: "\u95F4",
  \u{9594}: "\u95F5",
  \u{9598}: "\u95F8",
  \u{95a1}: "\u9602",
  \u{95a3}: "\u9601",
  \u{95a4}: "\u5408",
  \u{95a5}: "\u9600",
  \u{95a8}: "\u95FA",
  \u{95a9}: "\u95FD",
  \u{95ab}: "\u9603",
  \u{95ac}: "\u9606",
  \u{95ad}: "\u95FE",
  \u{95b1}: "\u9605",
  \u{95b6}: "\u960A",
  \u{95b9}: "\u9609",
  \u{95bb}: "\u960E",
  \u{95bc}: "\u960F",
  \u{95bd}: "\u960D",
  \u{95be}: "\u9608",
  \u{95bf}: "\u960C",
  \u{95c3}: "\u9612",
  \u{95c6}: "\u677F",
  \u{95c7}: "\u6697",
  \u{95c8}: "\u95F1",
  \u{95ca}: "\u9614",
  \u{95cb}: "\u9615",
  \u{95cc}: "\u9611",
  \u{95d0}: "\u9617",
  \u{95d3}: "\u95FF",
  \u{95d4}: "\u9616",
  \u{95d5}: "\u9619",
  \u{95d6}: "\u95EF",
  \u{95dc}: "\u5173",
  \u{95de}: "\u961A",
  \u{95e1}: "\u9610",
  \u{95e2}: "\u8F9F",
  \u{95e5}: "\u95FC",
  \u{9628}: "\u5384",
  \u{962c}: "\u5751",
  \u{962f}: "\u5740",
  \u{964f}: "\u968B",
  \u{9658}: "\u9649",
  \u{965d}: "\u9655",
  \u{965e}: "\u5347",
  \u{9663}: "\u9635",
  \u{9670}: "\u9634",
  \u{9673}: "\u9648",
  \u{9678}: "\u9646",
  \u{967d}: "\u9633",
  \u{9684}: "\u5824",
  \u{9689}: "\u9667",
  \u{968a}: "\u961F",
  \u{968e}: "\u9636",
  \u{9695}: "\u9668",
  \u{969b}: "\u9645",
  \u{96a4}: "\u9893",
  \u{96a8}: "\u968F",
  \u{96aa}: "\u9669",
  \u{96b1}: "\u9690",
  \u{96b4}: "\u9647",
  \u{96b8}: "\u96B6",
  \u{96bb}: "\u53EA",
  \u{96cb}: "\u96BD",
  \u{96d6}: "\u867D",
  \u{96d9}: "\u53CC",
  \u{96db}: "\u96CF",
  \u{96dc}: "\u6742",
  \u{96de}: "\u9E21",
  \u{96e2}: "\u79BB",
  \u{96e3}: "\u96BE",
  \u{96f2}: "\u4E91",
  \u{96fb}: "\u7535",
  \u{9724}: "\u6E9C",
  \u{9727}: "\u96FE",
  \u{973d}: "\u9701",
  \u{9742}: "\u96F3",
  \u{9744}: "\u972D",
  \u{9746}: "\u53C7",
  \u{9748}: "\u7075",
  \u{9749}: "\u53C6",
  \u{975a}: "\u9753",
  \u{975c}: "\u9759",
  \u{9766}: "\u817C",
  \u{9768}: "\u9765",
  \u{978f}: "\u5DE9",
  \u{97a6}: "\u79CB",
  \u{97c1}: "\u7F30",
  \u{97c3}: "\u9791",
  \u{97c6}: "\u5343",
  \u{97c9}: "\u97AF",
  \u{97cb}: "\u97E6",
  \u{97cc}: "\u97E7",
  \u{97cd}: "\u97E8",
  \u{97d3}: "\u97E9",
  \u{97d9}: "\u97EA",
  \u{97dc}: "\u97EC",
  \u{97de}: "\u97EB",
  \u{97fb}: "\u97F5",
  \u{97ff}: "\u54CD",
  \u{9801}: "\u9875",
  \u{9802}: "\u9876",
  \u{9803}: "\u9877",
  \u{9805}: "\u9879",
  \u{9806}: "\u987A",
  \u{9807}: "\u9878",
  \u{9808}: "\u987B",
  \u{980a}: "\u987C",
  \u{980c}: "\u9882",
  \u{980e}: "\u9880",
  \u{980f}: "\u9883",
  \u{9810}: "\u9884",
  \u{9811}: "\u987D",
  \u{9812}: "\u9881",
  \u{9813}: "\u987F",
  \u{9817}: "\u9887",
  \u{9818}: "\u9886",
  \u{981c}: "\u988C",
  \u{9821}: "\u9889",
  \u{9824}: "\u9890",
  \u{9826}: "\u988F",
  \u{982b}: "\u4FEF",
  \u{982d}: "\u5934",
  \u{9830}: "\u988A",
  \u{9832}: "\u988B",
  \u{9837}: "\u9894",
  \u{9838}: "\u9888",
  \u{9839}: "\u9893",
  \u{983b}: "\u9891",
  \u{9846}: "\u9897",
  \u{984c}: "\u9898",
  \u{984d}: "\u989D",
  \u{984e}: "\u816D",
  \u{984f}: "\u989C",
  \u{9852}: "\u9899",
  \u{9853}: "\u989B",
  \u{9854}: "\u989C",
  \u{9858}: "\u613F",
  \u{9859}: "\u98A1",
  \u{985b}: "\u98A0",
  \u{985e}: "\u7C7B",
  \u{9862}: "\u989F",
  \u{9865}: "\u98A2",
  \u{9867}: "\u987E",
  \u{986b}: "\u98A4",
  \u{986c}: "\u98A5",
  \u{986f}: "\u663E",
  \u{9870}: "\u98A6",
  \u{9871}: "\u9885",
  \u{9873}: "\u989E",
  \u{9874}: "\u98A7",
  \u{98a8}: "\u98CE",
  \u{98ae}: "\u98D1",
  \u{98af}: "\u98D2",
  \u{98b1}: "\u53F0",
  \u{98b3}: "\u522E",
  \u{98b6}: "\u98D3",
  \u{98b8}: "\u98D4",
  \u{98ba}: "\u626C",
  \u{98bc}: "\u98D5",
  \u{98c0}: "\u98D7",
  \u{98c4}: "\u98D8",
  \u{98c6}: "\u98D9",
  \u{98c8}: "\u98DA",
  \u{98db}: "\u98DE",
  \u{98e2}: "\u9965",
  \u{98e5}: "\u9966",
  \u{98e9}: "\u9968",
  \u{98ea}: "\u996A",
  \u{98eb}: "\u996B",
  \u{98ed}: "\u996C",
  \u{98ef}: "\u996D",
  \u{98f2}: "\u996E",
  \u{98f4}: "\u9974",
  \u{98fc}: "\u9972",
  \u{98fd}: "\u9971",
  \u{98fe}: "\u9970",
  \u{98ff}: "\u9973",
  \u{9903}: "\u997A",
  \u{9904}: "\u9978",
  \u{9905}: "\u997C",
  \u{9908}: "\u7CCD",
  \u{9909}: "\u9977",
  \u{990a}: "\u517B",
  \u{990c}: "\u9975",
  \u{990e}: "\u9979",
  \u{990f}: "\u997B",
  \u{9911}: "\u997D",
  \u{9912}: "\u9981",
  \u{9913}: "\u997F",
  \u{9914}: "\u54FA",
  \u{9918}: "\u4F59",
  \u{991a}: "\u80B4",
  \u{991b}: "\u9984",
  \u{991c}: "\u9983",
  \u{991e}: "\u996F",
  \u{9921}: "\u9985",
  \u{9928}: "\u9986",
  \u{992c}: "\u7CCA",
  \u{9931}: "\u7CC7",
  \u{9933}: "\u9967",
  \u{9935}: "\u5582",
  \u{9936}: "\u9989",
  \u{9937}: "\u9987",
  \u{993a}: "\u998E",
  \u{993c}: "\u9969",
  \u{993d}: "\u9988",
  \u{993e}: "\u998F",
  \u{993f}: "\u998A",
  \u{9943}: "\u998D",
  \u{9945}: "\u9992",
  \u{9948}: "\u9990",
  \u{9949}: "\u9991",
  \u{994a}: "\u9993",
  \u{994b}: "\u9988",
  \u{994c}: "\u9994",
  \u{9951}: "\u9965",
  \u{9952}: "\u9976",
  \u{9957}: "\u98E8",
  \u{995c}: "\u990D",
  \u{995e}: "\u998B",
  \u{995f}: "\u9995",
  \u{99ac}: "\u9A6C",
  \u{99ad}: "\u9A6D",
  \u{99ae}: "\u51AF",
  \u{99b1}: "\u9A6E",
  \u{99b3}: "\u9A70",
  \u{99b4}: "\u9A6F",
  \u{99c1}: "\u9A73",
  \u{99d0}: "\u9A7B",
  \u{99d1}: "\u9A7D",
  \u{99d2}: "\u9A79",
  \u{99d4}: "\u9A75",
  \u{99d5}: "\u9A7E",
  \u{99d8}: "\u9A80",
  \u{99d9}: "\u9A78",
  \u{99db}: "\u9A76",
  \u{99dd}: "\u9A7C",
  \u{99df}: "\u9A77",
  \u{99e2}: "\u9A88",
  \u{99ed}: "\u9A87",
  \u{99ee}: "\u9A73",
  \u{99f1}: "\u9A86",
  \u{99f8}: "\u9A8E",
  \u{99ff}: "\u9A8F",
  \u{9a01}: "\u9A8B",
  \u{9a03}: "\u5446",
  \u{9a05}: "\u9A93",
  \u{9a0d}: "\u9A92",
  \u{9a0e}: "\u9A91",
  \u{9a0f}: "\u9A90",
  \u{9a16}: "\u9A9B",
  \u{9a19}: "\u9A97",
  \u{9a23}: "\u9B03",
  \u{9a2b}: "\u9A9E",
  \u{9a2d}: "\u9A98",
  \u{9a2e}: "\u9A9D",
  \u{9a30}: "\u817E",
  \u{9a36}: "\u9A7A",
  \u{9a37}: "\u9A9A",
  \u{9a38}: "\u9A9F",
  \u{9a3e}: "\u9AA1",
  \u{9a40}: "\u84E6",
  \u{9a41}: "\u9A9C",
  \u{9a42}: "\u9A96",
  \u{9a43}: "\u9AA0",
  \u{9a44}: "\u9AA2",
  \u{9a45}: "\u9A71",
  \u{9a4a}: "\u9A85",
  \u{9a4d}: "\u9A81",
  \u{9a4f}: "\u9AA3",
  \u{9a55}: "\u9A84",
  \u{9a57}: "\u9A8C",
  \u{9a5a}: "\u60CA",
  \u{9a5b}: "\u9A7F",
  \u{9a5f}: "\u9AA4",
  \u{9a62}: "\u9A74",
  \u{9a64}: "\u9AA7",
  \u{9a65}: "\u9AA5",
  \u{9a6a}: "\u9A8A",
  \u{9aaf}: "\u80AE",
  \u{9acf}: "\u9AC5",
  \u{9ad2}: "\u810F",
  \u{9ad4}: "\u4F53",
  \u{9ad5}: "\u9ACC",
  \u{9ad6}: "\u9ACB",
  \u{9ae3}: "\u4EFF",
  \u{9aee}: "\u53D1",
  \u{9b06}: "\u677E",
  \u{9b0d}: "\u80E1",
  \u{9b1a}: "\u987B",
  \u{9b22}: "\u9B13",
  \u{9b25}: "\u6597",
  \u{9b27}: "\u95F9",
  \u{9b28}: "\u54C4",
  \u{9b29}: "\u960B",
  \u{9b2e}: "\u9604",
  \u{9b31}: "\u90C1",
  \u{9b4e}: "\u9B49",
  \u{9b58}: "\u9B47",
  \u{9b5a}: "\u9C7C",
  \u{9b5b}: "\u9C7D",
  \u{9b68}: "\u8C5A",
  \u{9b6f}: "\u9C81",
  \u{9b74}: "\u9C82",
  \u{9b77}: "\u9C7F",
  \u{9b81}: "\u9C85",
  \u{9b83}: "\u9C86",
  \u{9b8d}: "\u9C8F",
  \u{9b90}: "\u9C90",
  \u{9b91}: "\u9C8D",
  \u{9b92}: "\u9C8B",
  \u{9b93}: "\u9C8A",
  \u{9b9a}: "\u9C92",
  \u{9b9e}: "\u9C95",
  \u{9ba3}: "\u4C9F",
  \u{9ba6}: "\u9C96",
  \u{9baa}: "\u9C94",
  \u{9bab}: "\u9C9B",
  \u{9bad}: "\u9C91",
  \u{9bae}: "\u9C9C",
  \u{9bba}: "\u9C9D",
  \u{9bc0}: "\u9CA7",
  \u{9bc1}: "\u9CA0",
  \u{9bc7}: "\u9CA9",
  \u{9bc9}: "\u9CA4",
  \u{9bca}: "\u9CA8",
  \u{9bd4}: "\u9CBB",
  \u{9bd6}: "\u9CAD",
  \u{9bd7}: "\u9C9E",
  \u{9bdb}: "\u9CB7",
  \u{9bdd}: "\u9CB4",
  \u{9be1}: "\u9CB1",
  \u{9be2}: "\u9CB5",
  \u{9be4}: "\u9CB2",
  \u{9be7}: "\u9CB3",
  \u{9be8}: "\u9CB8",
  \u{9bea}: "\u9CAE",
  \u{9beb}: "\u9CB0",
  \u{9bf0}: "\u9C87",
  \u{9bf4}: "\u9CBA",
  \u{9bfd}: "\u9CAB",
  \u{9bff}: "\u9CCA",
  \u{9c02}: "\u9C97",
  \u{9c08}: "\u9CBD",
  \u{9c09}: "\u9CC7",
  \u{9c0c}: "\u4CA1",
  \u{9c0d}: "\u9CC5",
  \u{9c12}: "\u9CC6",
  \u{9c13}: "\u9CC3",
  \u{9c1b}: "\u9CC1",
  \u{9c1c}: "\u9CD2",
  \u{9c1f}: "\u9CD1",
  \u{9c20}: "\u9CCB",
  \u{9c23}: "\u9CA5",
  \u{9c25}: "\u9CCF",
  \u{9c27}: "\u4CA2",
  \u{9c28}: "\u9CCE",
  \u{9c29}: "\u9CD0",
  \u{9c2d}: "\u9CCD",
  \u{9c31}: "\u9CA2",
  \u{9c32}: "\u9CCC",
  \u{9c33}: "\u9CD3",
  \u{9c35}: "\u9CD8",
  \u{9c37}: "\u9CA6",
  \u{9c39}: "\u9CA3",
  \u{9c3b}: "\u9CD7",
  \u{9c3c}: "\u9CDB",
  \u{9c3e}: "\u9CD4",
  \u{9c45}: "\u9CD9",
  \u{9c48}: "\u9CD5",
  \u{9c49}: "\u9CD6",
  \u{9c52}: "\u9CDF",
  \u{9c54}: "\u9CDD",
  \u{9c56}: "\u9CDC",
  \u{9c57}: "\u9CDE",
  \u{9c58}: "\u9C9F",
  \u{9c5d}: "\u9CBC",
  \u{9c5f}: "\u9C8E",
  \u{9c60}: "\u9C99",
  \u{9c63}: "\u9CE3",
  \u{9c67}: "\u9CE2",
  \u{9c68}: "\u9CBF",
  \u{9c6d}: "\u9C9A",
  \u{9c77}: "\u9CC4",
  \u{9c78}: "\u9C88",
  \u{9c7a}: "\u9CA1",
  \u{9ce5}: "\u9E1F",
  \u{9ce7}: "\u51EB",
  \u{9ce9}: "\u9E20",
  \u{9cf3}: "\u51E4",
  \u{9cf4}: "\u9E23",
  \u{9cf6}: "\u9E22",
  \u{9cfe}: "\u4D13",
  \u{9d06}: "\u9E29",
  \u{9d07}: "\u9E28",
  \u{9d08}: "\u96C1",
  \u{9d09}: "\u9E26",
  \u{9d12}: "\u9E30",
  \u{9d15}: "\u9E35",
  \u{9d1b}: "\u9E33",
  \u{9d1d}: "\u9E32",
  \u{9d1e}: "\u9E2E",
  \u{9d1f}: "\u9E31",
  \u{9d23}: "\u9E2A",
  \u{9d26}: "\u9E2F",
  \u{9d28}: "\u9E2D",
  \u{9d2f}: "\u9E38",
  \u{9d30}: "\u9E39",
  \u{9d34}: "\u9E3B",
  \u{9d37}: "\u4D15",
  \u{9d3b}: "\u9E3F",
  \u{9d3f}: "\u9E3D",
  \u{9d41}: "\u4D14",
  \u{9d42}: "\u9E3A",
  \u{9d43}: "\u9E3C",
  \u{9d51}: "\u9E43",
  \u{9d52}: "\u9E46",
  \u{9d53}: "\u9E41",
  \u{9d5c}: "\u9E48",
  \u{9d5d}: "\u9E45",
  \u{9d60}: "\u9E44",
  \u{9d61}: "\u9E49",
  \u{9d6a}: "\u9E4C",
  \u{9d6c}: "\u9E4F",
  \u{9d6e}: "\u9E50",
  \u{9d6f}: "\u9E4E",
  \u{9d70}: "\u96D5",
  \u{9d72}: "\u9E4A",
  \u{9d84}: "\u4D16",
  \u{9d87}: "\u9E2B",
  \u{9d89}: "\u9E51",
  \u{9d8a}: "\u9E52",
  \u{9d8f}: "\u9E21",
  \u{9d93}: "\u9E4B",
  \u{9d96}: "\u9E59",
  \u{9d98}: "\u9E55",
  \u{9d9a}: "\u9E57",
  \u{9da1}: "\u9E56",
  \u{9da5}: "\u9E5B",
  \u{9da9}: "\u9E5C",
  \u{9daa}: "\u4D17",
  \u{9dac}: "\u9E27",
  \u{9daf}: "\u83BA",
  \u{9db1}: "\u9A9E",
  \u{9db4}: "\u9E64",
  \u{9dba}: "\u9E61",
  \u{9dbb}: "\u9E58",
  \u{9dbc}: "\u9E63",
  \u{9dbf}: "\u9E5A",
  \u{9dc2}: "\u9E5E",
  \u{9dc9}: "\u4D18",
  \u{9dd3}: "\u9E67",
  \u{9dd6}: "\u9E65",
  \u{9dd7}: "\u9E25",
  \u{9dd9}: "\u9E37",
  \u{9dda}: "\u9E68",
  \u{9de5}: "\u9E36",
  \u{9de6}: "\u9E6A",
  \u{9def}: "\u9E69",
  \u{9df0}: "\u71D5",
  \u{9df2}: "\u9E6B",
  \u{9df3}: "\u9E47",
  \u{9df4}: "\u9E47",
  \u{9df8}: "\u9E6C",
  \u{9df9}: "\u9E70",
  \u{9dfa}: "\u9E6D",
  \u{9e07}: "\u9E6F",
  \u{9e0a}: "\u4D19",
  \u{9e0c}: "\u9E71",
  \u{9e15}: "\u9E2C",
  \u{9e1a}: "\u9E66",
  \u{9e1b}: "\u9E73",
  \u{9e1d}: "\u9E42",
  \u{9e1e}: "\u9E3E",
  \u{9e75}: "\u5364",
  \u{9e79}: "\u54B8",
  \u{9e7a}: "\u9E7E",
  \u{9e7c}: "\u7877",
  \u{9e7d}: "\u76D0",
  \u{9e97}: "\u4E3D",
  \u{9ea5}: "\u9EA6",
  \u{9ea9}: "\u9EB8",
  \u{9eb5}: "\u9762",
  \u{9ebc}: "\u4E48",
  \u{9ec3}: "\u9EC4",
  \u{9ecc}: "\u9EC9",
  \u{9ede}: "\u70B9",
  \u{9ee8}: "\u515A",
  \u{9ef2}: "\u9EEA",
  \u{9ef4}: "\u9709",
  \u{9ef6}: "\u9EE1",
  \u{9ef7}: "\u9EE9",
  \u{9efd}: "\u9EFE",
  \u{9eff}: "\u9F0B",
  \u{9f07}: "\u9CCC",
  \u{9f09}: "\u9F0D",
  \u{9f15}: "\u51AC",
  \u{9f34}: "\u9F39",
  \u{9f4a}: "\u9F50",
  \u{9f4b}: "\u658B",
  \u{9f4e}: "\u8D4D",
  \u{9f4f}: "\u9F51",
  \u{9f52}: "\u9F7F",
  \u{9f54}: "\u9F80",
  \u{9f59}: "\u9F85",
  \u{9f5c}: "\u9F87",
  \u{9f5f}: "\u9F83",
  \u{9f60}: "\u9F86",
  \u{9f61}: "\u9F84",
  \u{9f63}: "\u51FA",
  \u{9f66}: "\u9F88",
  \u{9f67}: "\u556E",
  \u{9f6a}: "\u9F8A",
  \u{9f6c}: "\u9F89",
  \u{9f72}: "\u9F8B",
  \u{9f76}: "\u816D",
  \u{9f77}: "\u9F8C",
  \u{9f8d}: "\u9F99",
  \u{9f90}: "\u5E9E",
  \u{9f91}: "\u4DAE",
  \u{9f94}: "\u9F9A",
  \u{9f95}: "\u9F9B",
  \u{9f9c}: "\u9F9F",
  \u{fa0c}: "\u5140"
};

// src/services/personalCharacters.ts
var current = perSnapshot(() => ({ list: null }));
function characterPage(db, sql, args, range, allowed, after, mapLabel, includeLabels = !1) {
  let state = current(db), key = JSON.stringify([sql, args, range]), list = state.list;
  if (!list || list.key !== key) {
    let valid = allowed(), hits = /* @__PURE__ */ new Set, byLabel = /* @__PURE__ */ new Map, untracked = [], target = mapLabel, page = /* @__PURE__ */ new Set, pageRows = [], postings = 0, rows = db.query(sql);
    for (let row of rows.iterate(...args)) {
      let belongs = !1, hit = !1, labels = row.labels.includes(" ") ? row.labels.split(" ") : [row.labels];
      for (let label of labels) {
        if (!label || valid && !label.startsWith("\u25A1") && !valid.has(label))
          continue;
        hit = !0, ++postings;
        let ids = byLabel.get(label);
        if (!ids) {
          if (ids = postings <= 250000 && byLabel.size < 40000 ? [] : untracked, byLabel.set(label, ids), byLabel.size > after && page.size < 100) {
            if (page.add(label), target === "")
              target = label;
          }
        }
        if (target !== void 0 ? label === target : page.has(label))
          belongs = !0;
        if (postings <= 250000 && ids !== untracked)
          ids.push(row.id);
      }
      if (hit)
        hits.add(row.language);
      if (belongs)
        pageRows.push(row.id);
    }
    if (list = { key, byLabel, labels: [...byLabel.keys()], hits: [...hits] }, postings <= 250000 && byLabel.size <= 40000)
      state.list = list;
    return result(db, list, after, 100, mapLabel, pageRows, includeLabels);
  }
  let wanted = mapLabel === void 0 ? list.labels.slice(after, after + 100) : [mapLabel || list.labels[after]], ids = /* @__PURE__ */ new Set;
  for (let label of wanted)
    for (let id of list.byLabel.get(label) || [])
      ids.add(id);
  return result(db, list, after, 100, mapLabel, [...ids], includeLabels);
}
function result(db, list, after, pageSize, mapLabel, ids, includeLabels) {
  return {
    data: db.query("SELECT rowid AS cursor, * FROM langs WHERE rowid IN (SELECT value FROM json_each(?)) ORDER BY rowid").all(JSON.stringify(ids)),
    hits: list.hits,
    ...includeLabels && mapLabel === void 0 && list.labels.length <= after + pageSize ? { serverLabels: list.labels } : {},
    variants: mapLabel === void 0 ? list.labels.slice(after, after + pageSize) : list.labels,
    nextCursor: mapLabel === void 0 && list.labels.length > after + pageSize ? after + pageSize : null
  };
}
var lastReadings = perSnapshot(() => ({ match: "", rows: [] }));
function pronunciationBatch(db, match, restrict, args, after, allowed) {
  let source = db.query("SELECT rowid AS cursor, \u5B57\u7D44, \u8A9E\u8A00, \u8B80\u97F3, \u8A3B\u91CB FROM langs " + "WHERE langs MATCH ?" + restrict + " AND rowid > ? ORDER BY rowid LIMIT ?").all(match, ...args, after, 2049), extra = source.length > 2048;
  if (extra)
    source.pop();
  let nextCursor = extra ? source.at(-1).cursor : null, variants = /* @__PURE__ */ new Set, hits = /* @__PURE__ */ new Set;
  return { data: source.filter((row) => {
    let any = !1;
    for (let c of row.\u{5b57}\u{7d44}.split(/\s+/u)) {
      if (!c || allowed && !c.startsWith("\u25A1") && !allowed.has(c))
        continue;
      variants.add(c), any = !0;
    }
    if (any)
      hits.add(row.\u{8a9e}\u{8a00});
    return any;
  }), hits: [...hits], variants: [...variants], nextCursor, mapBatch: !0 };
}
function tableReadings(db, points, chars, withIds = !1) {
  let quote = (s) => '"' + s.replaceAll('"', '""') + '"', filters = [], where = [], args = [];
  if (chars) {
    let letters = [...new Set(chars.match(/[\p{Script=Han}\p{Co}\u3007\u25A1]/gu))];
    if (!letters.length)
      return [];
    return exactReadings(db, letters, points).map((r) => ({
      ...withIds ? { sourceId: r.cursor } : {},
      characters: r.\u{5b57}\u{7d44},
      language: r.\u{8a9e}\u{8a00},
      reading: r.\u{8b80}\u{97f3},
      note: r.\u{8a3b}\u{91cb}
    }));
  }
  if (!chars && !points?.length)
    throw Error("\u8BF7\u9009\u62E9\u8BED\u8A00\u70B9");
  if (points?.length) {
    if (points.every((p) => /[\p{L}\p{N}]/u.test(p)))
      filters.push("\u8A9E\u8A00 : (" + points.map(quote).join(" OR ") + ")");
    if (points.length === 1)
      where.push("\u8A9E\u8A00 = ?"), args.push(points[0]);
    else
      where.push("\u8A9E\u8A00 IN (SELECT value FROM json_each(?))"), args.push(JSON.stringify(points));
  }
  if (filters.length)
    where.push("langs MATCH ?"), args.push(filters.join(" AND "));
  return db.query("SELECT " + (withIds ? "rowid AS sourceId, " : "") + "\u5B57\u7D44 AS characters, \u8A9E\u8A00 AS language, \u8B80\u97F3 AS reading, \u8A3B\u91CB AS note " + "FROM langs WHERE " + where.join(" AND ") + " ORDER BY rowid").all(...args);
}
function exactReadings(db, input, points) {
  let chars = new Set(input.filter((c) => c && !/[\s\0]/u.test(c))), letters = Array.from(chars), languages = points?.length ? new Set(points) : null, quote = (s) => '"' + s.replaceAll('"', '""') + '"', scope = languages && languages.size <= 64 && [...languages].every((n) => /[\p{L}\p{N}]/u.test(n)) ? " AND \u8A9E\u8A00 : (" + [...languages].map(quote).join(" OR ") + ")" : "", result = /* @__PURE__ */ new Map, query = db.query("SELECT rowid AS cursor,\u5B57\u7D44,\u8A9E\u8A00,\u8B80\u97F3,\u8A3B\u91CB FROM langs WHERE langs MATCH ? ORDER BY rowid");
  for (let i = 0;i < letters.length; i += 64) {
    let match = "\u5B57\u7D44 : (" + letters.slice(i, i + 64).map(quote).join(" OR ") + ")" + scope;
    for (let r of query.iterate(match)) {
      if (result.has(r.cursor) || languages && !languages.has(r.\u{8a9e}\u{8a00}))
        continue;
      if (r.\u{5b57}\u{7d44}.split(/\s+/u).some((c) => chars.has(c)))
        result.set(r.cursor, r);
    }
  }
  let rows = [...result.values()];
  return letters.length <= 64 ? rows : rows.sort((a, b) => a.cursor - b.cursor);
}

// src/utils/index.ts
var escapeFTSQuery = (input) => input.replace(/["'():\[\]{}^~?\\/]/g, " ").replace(/\s+/g, " ").trim();

// src/services/char.ts
var quoteToken = (s) => '"' + s.replaceAll('"', '""') + '"';
function charactersInRange(variants, range) {
  if (!range)
    return variants;
  let allowed = new Set(dbClient.query("SELECT \u6F22\u5B57 AS char FROM mcpdict WHERE \u5206\u985E MATCH ? AND \u6F22\u5B57 IN (SELECT value FROM json_each(?))").all(quoteToken(range), JSON.stringify(variants)).map((r) => r.char));
  return variants.filter((c) => c.startsWith("\u25A1") || allowed.has(c));
}
var annotationForms = /* @__PURE__ */ new Map;
for (let [traditional, simplified] of Object.entries(t2s_char_default)) {
  let forms = annotationForms.get(simplified) ?? /* @__PURE__ */ new Set([simplified]);
  forms.add(traditional), annotationForms.set(simplified, forms);
}
function annotationGroups(query) {
  let tokens = splitUnicodeStringIgnoreSequence(query).filter((token) => token.trim()), mapping = t2s_char_default;
  return tokens.map((token) => Array.from(annotationForms.get(mapping[token] ?? token) ?? [token]));
}
function annotationMatch(groupsOfForms) {
  let groups = groupsOfForms.map((forms, index) => {
    let suffix = index === groupsOfForms.length - 1 ? "*" : "";
    return `(${Array.from(forms, (form) => `"${form.replace(/"/g, '""')}"${suffix}`).join(" OR ")})`;
  });
  return `${ZhuShi} : (${groups.join(" AND ") || '""'})`;
}
function queryChars(charList, dialectList) {
  if (personalSearch)
    return exactReadings(dbClient, charList, dialectList);
  let charStr = `${ZiZu} : (${charList.map(quoteToken).join(" OR ")})`, broad = !!dialectList && dialectList.length > 100, dialectStr = !broad && dialectList && Array.isArray(dialectList) && dialectList.length > 0 ? `AND ${YuYan} : (${dialectList.map(quoteToken).join(" OR ")})` : "", match = charStr + " " + dialectStr, rows = dbClient.query("SELECT * FROM langs WHERE langs MATCH ?").all(match);
  if (!broad)
    return rows;
  let wanted = new Set(dialectList);
  return rows.filter((row) => wanted.has(row[YuYan]));
}
function queryCharsByType(queryStr, queryType, dialectList, after, range, alternatives, mapLabel, cachePoints, mapReadings = !1) {
  queryStr = escapeFTSQuery(queryStr);
  let cached = personalSearch && Array.isArray(cachePoints) && cachePoints.length > 0, forms = queryType === "zhushi" ? annotationGroups(queryStr) : [], searchStr = "", broad = !!dialectList && dialectList.length > 100, dialectStr = !broad && dialectList && Array.isArray(dialectList) && dialectList.length > 0 ? `AND ${YuYan} : (${dialectList.map(quoteToken).join(" OR ")})` : "";
  if (queryType == "duyin") {
    let inputs = [DuYin + " : " + quoteToken(queryStr) + "*"];
    for (let [point, list] of Object.entries(alternatives || {}))
      for (let value of list)
        inputs.push("(" + YuYan + " : " + quoteToken(point) + " AND " + DuYin + " : " + quoteToken(value) + "*)");
    searchStr = "(" + inputs.join(" OR ") + ")";
  } else if (queryType == "zhushi")
    searchStr = annotationMatch(forms);
  else if (queryType == "cidian")
    ;
  let match = searchStr + " " + dialectStr, restrict = broad ? " AND " + YuYan + " IN (SELECT value FROM json_each(?))" : "", args = broad ? [match, JSON.stringify(dialectList)] : [match];
  if (cached) {
    if (!cachePoints.every((name) => typeof name === "string"))
      throw Error("\u65E0\u6548\u7684\u7F13\u5B58\u8BED\u8A00\u70B9");
    restrict += " AND " + YuYan + " NOT IN (SELECT value FROM json_each(?))", args.push(JSON.stringify(cachePoints));
  }
  let pageSize = 100, labelsSQL = `SELECT rowid AS id, ${ZiZu} AS labels, ${YuYan} AS language FROM langs WHERE langs MATCH ?${restrict} ORDER BY rowid`, readRange = () => queryType === "duyin" && range ? new Set(dbClient.query("SELECT \u6F22\u5B57 FROM mcpdict WHERE \u5206\u985E MATCH ?").all(quoteToken(range)).map((x) => x.\u{6f22}\u{5b57})) : null, valid, filterRange = () => valid === void 0 ? valid = readRange() : valid, replaced = cached ? new Set(cachePoints) : null, localOnly = !!dialectList?.length && replaced && dialectList.every((point) => replaced.has(point));
  if (after === void 0) {
    let data = localOnly ? [] : dbClient.query("SELECT * FROM langs WHERE langs MATCH ?" + restrict + " LIMIT 50").all(...args), variants = new Set(data.flatMap((row) => row[ZiZu].split(" ").filter(Boolean)));
    return { data, variants: [...variants], nextCursor: null, ...cached && { cache: { query: queryStr, forms } } };
  }
  if (!Number.isSafeInteger(after) || after < 0)
    throw Error("\u65E0\u6548\u7684\u5206\u9875\u6E38\u6807");
  if (personalSearch && mapReadings && queryType === "duyin" && mapLabel === void 0) {
    let allowed = filterRange(), batch = localOnly ? { data: [], hits: [], variants: [], nextCursor: null, mapBatch: !0 } : pronunciationBatch(dbClient, match, restrict, args.slice(1), after, allowed);
    if (!cached || after > 0)
      return batch;
    return { ...batch, cache: { query: queryStr, forms, allowed: allowed ? [...allowed] : null } };
  }
  if (personalSearch) {
    let page = localOnly ? { data: [], hits: [], variants: [], serverLabels: [], nextCursor: null } : characterPage(dbClient, labelsSQL, args, range, filterRange, after, mapLabel, cached);
    if (!cached)
      return page;
    let allowed = filterRange();
    return { ...page, cache: { query: queryStr, forms, allowed: allowed ? [...allowed] : null } };
  }
  let allowed = filterRange(), hits = /* @__PURE__ */ new Set, seen = /* @__PURE__ */ new Set, page = /* @__PURE__ */ new Set, rowIds = [], matches = dbClient.query(labelsSQL);
  for (let row of matches.iterate(...args)) {
    let belongs = !1;
    for (let label of row.labels.split(" ")) {
      if (!label || allowed && !label.startsWith("\u25A1") && !allowed.has(label))
        continue;
      if (hits.add(row.language), !seen.has(label)) {
        if (seen.add(label), seen.size > after && page.size < pageSize)
          page.add(label);
      }
      if (mapLabel !== void 0 ? label === (mapLabel || page.values().next().value) : page.has(label))
        belongs = !0;
    }
    if (belongs)
      rowIds.push(row.id);
  }
  return { data: dbClient.query("SELECT rowid AS cursor, * FROM langs WHERE rowid IN (SELECT value FROM json_each(?)) ORDER BY rowid").all(JSON.stringify(rowIds)), hits: [...hits], variants: mapLabel !== void 0 ? [...seen] : [...page], nextCursor: mapLabel === void 0 && seen.size > after + pageSize ? after + pageSize : null };
}
function queryCharInfo(char, infoKeyList) {
  return dbClient.query("SELECT * FROM mcpdict WHERE \u6F22\u5B57 MATCH ?").all(quoteToken(char)).map((row) => Object.fromEntries(Object.entries(row).filter(([key]) => key === HanZi || !infoKeyList.length || infoKeyList.includes(key))));
}
var variantMap = perSnapshot((db) => {
  let index = /* @__PURE__ */ new Map;
  function add(a, b) {
    if (!index.has(a))
      index.set(a, /* @__PURE__ */ new Set);
    index.get(a).add(b);
  }
  for (let { \u{6f22}\u{5b57}, \u{7570}\u{9ad4}\u{5b57} } of db.query("SELECT \u6F22\u5B57,\u7570\u9AD4\u5B57 FROM mcpdict WHERE \u7570\u9AD4\u5B57<>''").iterate())
    for (let c of \u{7570}\u{9ad4}\u{5b57}.split(/\s+/u))
      if (c && c !== \u{6f22}\u{5b57})
        add(c, \u{6f22}\u{5b57}), add(\u{6f22}\u{5b57}, c);
  return index;
});
function variantGroups(chars) {
  let index = variantMap(dbClient);
  return chars.map((char) => ({ char, variants: [char, ...index.get(char) || []] }));
}
function queryVariants(charList) {
  let hanziCharList = personalSearch ? charList.filter((c) => /^[\p{L}\p{N}\p{Co}\u25A1]$/u.test(c)) : extractHanzi(charList.join("")), variants = [];
  if (personalSearch)
    return variantGroups(hanziCharList).flatMap((g) => g.variants);
  return hanziCharList.forEach((char) => {
    variants.push(char);
    let sqlStr = `SELECT ${HanZi} FROM mcpdict WHERE ${YiTiZi} MATCH '${char}'`;
    dbClient.query(sqlStr).all().forEach((row) => {
      variants.push(row[HanZi]);
    });
  }), variants.filter((ele) => !!ele);
}

// src/routes/char.ts
var charRoutes = new Elysia().group("/char", (app) => app.post("/", ({ body, store }) => {
  let { charList, dialectList } = body;
  if (!personalSearch && extractHanzi(charList.join("")).length === 0)
    throw Error("\u8BF7\u4F20\u5165\u6B63\u786E\u7684\u6C49\u5B57\uFF01");
  if (!charList || !Array.isArray(charList) || dialectList && !Array.isArray(dialectList))
    throw Error("\u8BF7\u4F20\u5165\u6B63\u786E\u7684\u67E5\u8BE2\u53C2\u6570");
  if (personalSearch) {
    if (!charList.every((c) => typeof c === "string" && c.length <= 16))
      throw Error("\u8BF7\u4F20\u5165\u6709\u6548\u7684\u5355\u5B57\u5217\u8868");
    charList = [...new Set(charList)];
  } else if (charList.length > 100)
    throw Error("\u5355\u6B21\u67E5\u8BE2\uFF0C\u4E0D\u80FD\u8D85\u8FC7100\u4E2A\u6C49\u5B57\uFF01");
  if (personalSearch) {
    let groups = variantGroups(charList.filter((c) => c && !/[\0\s]/u.test(c))), variants = charactersInRange([...new Set(groups.flatMap((g) => g.variants))], body.range), allowed = new Set(variants);
    for (let group of groups)
      group.variants = group.variants.filter((c) => allowed.has(c));
    return { data: queryChars(variants, dialectList), variants, groups };
  }
  let variants = charactersInRange(queryVariants(charList), body.range);
  if (!variants.length)
    return { data: [], variants };
  return { data: queryChars(variants, dialectList), variants };
}).post("/byType", ({ body, store }) => {
  if (personalSearch)
    return searchPage(body);
  let { queryStr, dialectList, queryType } = body;
  return queryCharsByType(queryStr, queryType, dialectList, body.after, body.range, body.alternatives, body.mapLabel, body.cachePoints, body.mapReadings === !0);
}).get("/variant", ({ query }) => {
  if (!query.q)
    throw Error("\u8BF7\u4F20\u5165\u6C49\u5B57\uFF01");
  if (typeof query.q !== "string")
    throw Error("\u8BF7\u4F20\u5165\u6B63\u786E\u7684\u6C49\u5B57\uFF01");
  let charList = (query.q ?? "").split(",").filter((char) => char);
  return queryVariants(charList);
}).post("/long", ({ body }) => {
  let { charList, dialectName } = body;
  if (charList.length === 0)
    throw Error("\u8BF7\u4F20\u5165\u957F\u6587\uFF01");
  if (charList.length > 1000)
    throw Error("\u5355\u6B21\u957F\u6587\u6CE8\u97F3\uFF0C\u4E0D\u80FD\u8D85\u8FC71000\u4E2A\u6C49\u5B57\uFF01");
  if (!dialectName)
    throw Error("\u8BF7\u9009\u62E9\u65B9\u8A00\u4EE5\u540E\u518D\u8FDB\u884C\u957F\u6587\u641C\u7D22\uFF01");
  let variants = queryVariants(charList);
  return { data: queryChars(variants, [dialectName]), variants };
}).post("/info", ({ body }) => {
  let { char, infoKeyList } = body;
  if (!char)
    throw Error("\u8BF7\u4F20\u5165\u6C49\u5B57\uFF01");
  if (!infoKeyList || !Array.isArray(infoKeyList) || infoKeyList.length === 0)
    throw Error("\u8BF7\u4F20\u5165\u9700\u8981\u67E5\u8BE2\u7684\u4FE1\u606F\u540D\u79F0\uFF01");
  return queryCharInfo(char, infoKeyList);
}));

// src/routes/words.ts
import { Database as Database2 } from "bun:sqlite";
// ../../../trial/web/node_modules/tongwen-dict/dist/t2s-char.json
var t2s_char_default2 = {
  \u{3473}: "\u3447",
  \u{361a}: "\u360E",
  \u{396e}: "\u3918",
  \u{3a73}: "\u39D0",
  \u{43b1}: "\u43AC",
  \u{4661}: "\u464C",
  \u{477c}: "\u478D",
  \u{4947}: "\u4982",
  \u{499b}: "\u49B6",
  \u{499f}: "\u49B7",
  \u{4c77}: "\u4CA3",
  \u{4e1f}: "\u4E22",
  \u{4e26}: "\u5E76",
  \u{4e3c}: "\u4E95",
  \u{4e7e}: "\u5E72",
  \u{4e82}: "\u4E71",
  \u{4e99}: "\u4E98",
  \u{4e9e}: "\u4E9A",
  \u{4f15}: "\u592B",
  \u{4f47}: "\u4F2B",
  \u{4f48}: "\u5E03",
  \u{4f54}: "\u5360",
  \u{4f6a}: "\u5F8A",
  \u{4f75}: "\u5E76",
  \u{4f86}: "\u6765",
  \u{4f96}: "\u4ED1",
  \u{4f9a}: "\u5F87",
  \u{4fb6}: "\u4FA3",
  \u{4fb7}: "\u5C40",
  \u{4fc1}: "\u4FE3",
  \u{4fc2}: "\u7CFB",
  \u{4fe0}: "\u4FA0",
  \u{5000}: "\u4F25",
  \u{5006}: "\u4FE9",
  \u{5009}: "\u4ED3",
  \u{500b}: "\u4E2A",
  \u{5011}: "\u4EEC",
  \u{5016}: "\u5E78",
  \u{5023}: "\u4EFF",
  \u{502b}: "\u4F26",
  \u{5049}: "\u4F1F",
  \u{506a}: "\u903C",
  \u{5074}: "\u4FA7",
  \u{5075}: "\u4FA6",
  \u{507a}: "\u54B1",
  \u{507d}: "\u4F2A",
  \u{5091}: "\u6770",
  \u{5096}: "\u4F27",
  \u{5098}: "\u4F1E",
  \u{5099}: "\u5907",
  \u{509a}: "\u6548",
  \u{50a2}: "\u5BB6",
  \u{50ad}: "\u4F63",
  \u{50af}: "\u506C",
  \u{50b3}: "\u4F20",
  \u{50b4}: "\u4F1B",
  \u{50b5}: "\u503A",
  \u{50b7}: "\u4F24",
  \u{50be}: "\u503E",
  \u{50c2}: "\u507B",
  \u{50c5}: "\u4EC5",
  \u{50c9}: "\u4F65",
  \u{50ca}: "\u4ED9",
  \u{50d1}: "\u4FA8",
  \u{50d5}: "\u4EC6",
  \u{50de}: "\u4F2A",
  \u{50e3}: "\u50ED",
  \u{50e5}: "\u4FA5",
  \u{50e8}: "\u507E",
  \u{50f1}: "\u96C7",
  \u{50f9}: "\u4EF7",
  \u{5100}: "\u4EEA",
  \u{5102}: "\u4FAC",
  \u{5104}: "\u4EBF",
  \u{5105}: "\u5F53",
  \u{5108}: "\u4FA9",
  \u{5109}: "\u4FED",
  \u{5110}: "\u50A7",
  \u{5114}: "\u4FE6",
  \u{5115}: "\u4FAA",
  \u{5118}: "\u5C3D",
  \u{511f}: "\u507F",
  \u{512a}: "\u4F18",
  \u{5132}: "\u50A8",
  \u{5137}: "\u4FEA",
  \u{5138}: "\u7F57",
  \u{513a}: "\u50A9",
  \u{513b}: "\u50A5",
  \u{513c}: "\u4FE8",
  \u{5147}: "\u51F6",
  \u{514c}: "\u5151",
  \u{5152}: "\u513F",
  \u{5157}: "\u5156",
  \u{5167}: "\u5185",
  \u{5169}: "\u4E24",
  \u{518a}: "\u518C",
  \u{5191}: "\u80C4",
  \u{51aa}: "\u5E42",
  \u{51c5}: "\u6DB8",
  \u{51c8}: "\u51C0",
  \u{51cd}: "\u51BB",
  \u{51dc}: "\u51DB",
  \u{51f1}: "\u51EF",
  \u{5225}: "\u522B",
  \u{522a}: "\u5220",
  \u{5244}: "\u522D",
  \u{5247}: "\u5219",
  \u{5249}: "\u9509",
  \u{524b}: "\u514B",
  \u{524e}: "\u5239",
  \u{5257}: "\u522C",
  \u{525b}: "\u521A",
  \u{525d}: "\u5265",
  \u{526e}: "\u5250",
  \u{5274}: "\u5240",
  \u{5275}: "\u521B",
  \u{5277}: "\u94F2",
  \u{5283}: "\u5212",
  \u{5284}: "\u672D",
  \u{5287}: "\u5267",
  \u{5289}: "\u5218",
  \u{528a}: "\u523D",
  \u{528c}: "\u523F",
  \u{528d}: "\u5251",
  \u{5291}: "\u5242",
  \u{52bb}: "\u5321",
  \u{52c1}: "\u52B2",
  \u{52d5}: "\u52A8",
  \u{52d7}: "\u52D6",
  \u{52d9}: "\u52A1",
  \u{52db}: "\u52CB",
  \u{52dd}: "\u80DC",
  \u{52de}: "\u52B3",
  \u{52e2}: "\u52BF",
  \u{52e3}: "\u7EE9",
  \u{52e6}: "\u527F",
  \u{52e9}: "\u52DA",
  \u{52f1}: "\u52A2",
  \u{52f3}: "\u52CB",
  \u{52f5}: "\u52B1",
  \u{52f8}: "\u529D",
  \u{52fb}: "\u5300",
  \u{530b}: "\u9676",
  \u{532d}: "\u5326",
  \u{532f}: "\u6C47",
  \u{5331}: "\u532E",
  \u{5340}: "\u533A",
  \u{5344}: "\u5EFF",
  \u{5354}: "\u534F",
  \u{536c}: "\u6602",
  \u{5379}: "\u6064",
  \u{537b}: "\u5374",
  \u{5399}: "\u538D",
  \u{53ad}: "\u538C",
  \u{53b2}: "\u5389",
  \u{53b4}: "\u53A3",
  \u{53c3}: "\u53C2",
  \u{53e1}: "\u777F",
  \u{53e2}: "\u4E1B",
  \u{540b}: "\u5BF8",
  \u{540e}: "\u540E",
  \u{5433}: "\u5434",
  \u{5436}: "\u5450",
  \u{5442}: "\u5415",
  \u{544e}: "\u5C3A",
  \u{54b7}: "\u5555",
  \u{54bc}: "\u5459",
  \u{54e1}: "\u5458",
  \u{5504}: "\u5457",
  \u{551d}: "\u55CA",
  \u{5538}: "\u5FF5",
  \u{554f}: "\u95EE",
  \u{5553}: "\u542F",
  \u{5557}: "\u5556",
  \u{555e}: "\u54D1",
  \u{555f}: "\u542F",
  \u{5562}: "\u5521",
  \u{5563}: "\u8854",
  \u{558e}: "\u359E",
  \u{559a}: "\u5524",
  \u{55aa}: "\u4E27",
  \u{55ab}: "\u5403",
  \u{55ac}: "\u4E54",
  \u{55ae}: "\u5355",
  \u{55b2}: "\u54DF",
  \u{55c6}: "\u545B",
  \u{55c7}: "\u556C",
  \u{55ce}: "\u5417",
  \u{55da}: "\u545C",
  \u{55e9}: "\u5522",
  \u{55f6}: "\u54D4",
  \u{5606}: "\u53F9",
  \u{560d}: "\u55BD",
  \u{5614}: "\u5455",
  \u{5616}: "\u5567",
  \u{5617}: "\u5C1D",
  \u{561c}: "\u551B",
  \u{5629}: "\u54D7",
  \u{562e}: "\u5520",
  \u{562f}: "\u5578",
  \u{5630}: "\u53FD",
  \u{5635}: "\u54D3",
  \u{5638}: "\u5452",
  \u{5641}: "\u6076",
  \u{5653}: "\u5618",
  \u{565d}: "\u549D",
  \u{5660}: "\u54D2",
  \u{5665}: "\u54DD",
  \u{5666}: "\u54D5",
  \u{566f}: "\u55F3",
  \u{5672}: "\u54D9",
  \u{5674}: "\u55B7",
  \u{5678}: "\u5428",
  \u{5679}: "\u5F53",
  \u{5680}: "\u549B",
  \u{5687}: "\u5413",
  \u{568c}: "\u54DC",
  \u{5690}: "\u5C1D",
  \u{5695}: "\u565C",
  \u{5699}: "\u556E",
  \u{56a5}: "\u54BD",
  \u{56a6}: "\u5456",
  \u{56a8}: "\u5499",
  \u{56ae}: "\u5411",
  \u{56b3}: "\u55BE",
  \u{56b4}: "\u4E25",
  \u{56b6}: "\u5624",
  \u{56c0}: "\u556D",
  \u{56c1}: "\u55EB",
  \u{56c2}: "\u56A3",
  \u{56c5}: "\u5181",
  \u{56c8}: "\u5453",
  \u{56c9}: "\u5570",
  \u{56cc}: "\u82CF",
  \u{56d1}: "\u5631",
  \u{56d3}: "\u556E",
  \u{56ea}: "\u56F1",
  \u{5707}: "\u56F5",
  \u{570b}: "\u56FD",
  \u{570d}: "\u56F4",
  \u{570f}: "\u5708",
  \u{5712}: "\u56ED",
  \u{5713}: "\u5706",
  \u{5716}: "\u56FE",
  \u{5718}: "\u56E2",
  \u{5775}: "\u4E18",
  \u{57dc}: "\u91CE",
  \u{57e1}: "\u57AD",
  \u{57f7}: "\u6267",
  \u{57fc}: "\u5D0E",
  \u{5805}: "\u575A",
  \u{580a}: "\u57A9",
  \u{5816}: "\u57B4",
  \u{581d}: "\u57DA",
  \u{582f}: "\u5C27",
  \u{5831}: "\u62A5",
  \u{5834}: "\u573A",
  \u{584a}: "\u5757",
  \u{584b}: "\u8314",
  \u{584f}: "\u57B2",
  \u{5852}: "\u57D8",
  \u{5857}: "\u6D82",
  \u{585a}: "\u51A2",
  \u{5862}: "\u575E",
  \u{5864}: "\u57D9",
  \u{5875}: "\u5C18",
  \u{5879}: "\u5811",
  \u{588a}: "\u57AB",
  \u{5891}: "\u5892",
  \u{589c}: "\u5760",
  \u{58ab}: "\u6A3D",
  \u{58ae}: "\u5815",
  \u{58b3}: "\u575F",
  \u{58bb}: "\u5899",
  \u{58be}: "\u57A6",
  \u{58c7}: "\u575B",
  \u{58ce}: "\u57D9",
  \u{58d3}: "\u538B",
  \u{58d8}: "\u5792",
  \u{58d9}: "\u5739",
  \u{58da}: "\u5786",
  \u{58de}: "\u574F",
  \u{58df}: "\u5784",
  \u{58e2}: "\u575C",
  \u{58e9}: "\u575D",
  \u{58ef}: "\u58EE",
  \u{58fa}: "\u58F6",
  \u{58fd}: "\u5BFF",
  \u{5920}: "\u591F",
  \u{5922}: "\u68A6",
  \u{593e}: "\u5939",
  \u{5950}: "\u5942",
  \u{5967}: "\u5965",
  \u{5969}: "\u5941",
  \u{596a}: "\u593A",
  \u{596e}: "\u594B",
  \u{599d}: "\u5986",
  \u{59cd}: "\u59D7",
  \u{59e6}: "\u5978",
  \u{59ea}: "\u4F84",
  \u{5a1b}: "\u5A31",
  \u{5a41}: "\u5A04",
  \u{5a66}: "\u5987",
  \u{5a6c}: "\u6DEB",
  \u{5a6d}: "\u5A05",
  \u{5aa7}: "\u5A32",
  \u{5aae}: "\u5077",
  \u{5aaf}: "\u59AB",
  \u{5abc}: "\u5AAA",
  \u{5abd}: "\u5988",
  \u{5abf}: "\u6127",
  \u{5acb}: "\u8885",
  \u{5ad7}: "\u59AA",
  \u{5af5}: "\u59A9",
  \u{5afb}: "\u5A34",
  \u{5aff}: "\u5A73",
  \u{5b08}: "\u5A06",
  \u{5b0b}: "\u5A75",
  \u{5b0c}: "\u5A07",
  \u{5b19}: "\u5AF1",
  \u{5b1d}: "\u8885",
  \u{5b21}: "\u5AD2",
  \u{5b24}: "\u5B37",
  \u{5b2a}: "\u5AD4",
  \u{5b2d}: "\u5976",
  \u{5b30}: "\u5A74",
  \u{5b38}: "\u5A76",
  \u{5b43}: "\u5A18",
  \u{5b4c}: "\u5A08",
  \u{5b6b}: "\u5B59",
  \u{5b78}: "\u5B66",
  \u{5b7f}: "\u5B6A",
  \u{5bae}: "\u5BAB",
  \u{5bd8}: "\u7F6E",
  \u{5be2}: "\u5BDD",
  \u{5be6}: "\u5B9E",
  \u{5be7}: "\u5B81",
  \u{5be9}: "\u5BA1",
  \u{5beb}: "\u5199",
  \u{5bec}: "\u5BBD",
  \u{5bf5}: "\u5BA0",
  \u{5bf6}: "\u5B9D",
  \u{5c07}: "\u5C06",
  \u{5c08}: "\u4E13",
  \u{5c0b}: "\u5BFB",
  \u{5c0d}: "\u5BF9",
  \u{5c0e}: "\u5BFC",
  \u{5c37}: "\u5C34",
  \u{5c46}: "\u5C4A",
  \u{5c4d}: "\u5C38",
  \u{5c5c}: "\u5C49",
  \u{5c5d}: "\u6249",
  \u{5c62}: "\u5C61",
  \u{5c64}: "\u5C42",
  \u{5c68}: "\u5C66",
  \u{5c6c}: "\u5C5E",
  \u{5ca1}: "\u5188",
  \u{5cf4}: "\u5C98",
  \u{5cf6}: "\u5C9B",
  \u{5cfd}: "\u5CE1",
  \u{5d0d}: "\u5D03",
  \u{5d11}: "\u6606",
  \u{5d17}: "\u5C97",
  \u{5d19}: "\u4ED1",
  \u{5d20}: "\u5CBD",
  \u{5d22}: "\u5CE5",
  \u{5d33}: "\u5D5B",
  \u{5d50}: "\u5C9A",
  \u{5d52}: "\u5CA9",
  \u{5d81}: "\u5D5D",
  \u{5d84}: "\u5D2D",
  \u{5d87}: "\u5C96",
  \u{5d94}: "\u5D5A",
  \u{5d97}: "\u5D02",
  \u{5da0}: "\u5CE4",
  \u{5da2}: "\u5CE3",
  \u{5da7}: "\u5CC4",
  \u{5da8}: "\u5CC3",
  \u{5db8}: "\u5D58",
  \u{5dba}: "\u5CAD",
  \u{5dbc}: "\u5C7F",
  \u{5dbd}: "\u5CB3",
  \u{5dcb}: "\u5CBF",
  \u{5dd2}: "\u5CE6",
  \u{5dd4}: "\u5DC5",
  \u{5dd6}: "\u5CA9",
  \u{5df0}: "\u5DEF",
  \u{5df9}: "\u537A",
  \u{5e25}: "\u5E05",
  \u{5e2b}: "\u5E08",
  \u{5e33}: "\u5E10",
  \u{5e36}: "\u5E26",
  \u{5e40}: "\u5E27",
  \u{5e43}: "\u5E0F",
  \u{5e57}: "\u5E3C",
  \u{5e58}: "\u5E3B",
  \u{5e5f}: "\u5E1C",
  \u{5e63}: "\u5E01",
  \u{5e6b}: "\u5E2E",
  \u{5e6c}: "\u5E31",
  \u{5e77}: "\u5E76",
  \u{5e79}: "\u5E72",
  \u{5e7e}: "\u51E0",
  \u{5e82}: "\u4EC4",
  \u{5eab}: "\u5E93",
  \u{5ec1}: "\u5395",
  \u{5ec2}: "\u53A2",
  \u{5ec4}: "\u53A9",
  \u{5ec8}: "\u53A6",
  \u{5ece}: "\u5EBC",
  \u{5eda}: "\u53A8",
  \u{5edd}: "\u53AE",
  \u{5edf}: "\u5E99",
  \u{5ee0}: "\u5382",
  \u{5ee1}: "\u5E91",
  \u{5ee2}: "\u5E9F",
  \u{5ee3}: "\u5E7F",
  \u{5ee9}: "\u5EEA",
  \u{5eec}: "\u5E90",
  \u{5ef1}: "\u75C8",
  \u{5ef3}: "\u5385",
  \u{5f12}: "\u5F11",
  \u{5f14}: "\u540A",
  \u{5f33}: "\u5F2A",
  \u{5f35}: "\u5F20",
  \u{5f37}: "\u5F3A",
  \u{5f46}: "\u522B",
  \u{5f48}: "\u5F39",
  \u{5f4c}: "\u5F25",
  \u{5f4e}: "\u5F2F",
  \u{5f59}: "\u6C47",
  \u{5f5a}: "\u6C47",
  \u{5f65}: "\u5F66",
  \u{5f6b}: "\u96D5",
  \u{5f7f}: "\u4F5B",
  \u{5f8c}: "\u540E",
  \u{5f91}: "\u5F84",
  \u{5f9e}: "\u4ECE",
  \u{5fa0}: "\u5F95",
  \u{5fa9}: "\u590D",
  \u{5fac}: "\u65C1",
  \u{5fb5}: "\u5F81",
  \u{5fb9}: "\u5F7B",
  \u{6046}: "\u6052",
  \u{6065}: "\u803B",
  \u{6085}: "\u60A6",
  \u{60b5}: "\u6005",
  \u{60b6}: "\u95F7",
  \u{60bd}: "\u51C4",
  \u{60c7}: "\u6566",
  \u{60e1}: "\u6076",
  \u{60f1}: "\u607C",
  \u{60f2}: "\u607D",
  \u{60f7}: "\u8822",
  \u{60fb}: "\u607B",
  \u{611b}: "\u7231",
  \u{611c}: "\u60EC",
  \u{6128}: "\u60AB",
  \u{6134}: "\u6006",
  \u{6137}: "\u607A",
  \u{613e}: "\u5FFE",
  \u{6144}: "\u6817",
  \u{6147}: "\u6BB7",
  \u{614b}: "\u6001",
  \u{614d}: "\u6120",
  \u{6158}: "\u60E8",
  \u{615a}: "\u60ED",
  \u{615f}: "\u6078",
  \u{6163}: "\u60EF",
  \u{616a}: "\u6004",
  \u{616b}: "\u6002",
  \u{616e}: "\u8651",
  \u{6173}: "\u60AD",
  \u{6176}: "\u5E86",
  \u{617c}: "\u621A",
  \u{617e}: "\u6B32",
  \u{6182}: "\u5FE7",
  \u{618a}: "\u60EB",
  \u{6190}: "\u601C",
  \u{6191}: "\u51ED",
  \u{6192}: "\u6126",
  \u{619a}: "\u60EE",
  \u{61a4}: "\u6124",
  \u{61ab}: "\u60AF",
  \u{61ae}: "\u6003",
  \u{61b2}: "\u5BAA",
  \u{61b6}: "\u5FC6",
  \u{61c3}: "\u52E4",
  \u{61c7}: "\u6073",
  \u{61c9}: "\u5E94",
  \u{61cc}: "\u603F",
  \u{61cd}: "\u61D4",
  \u{61de}: "\u8499",
  \u{61df}: "\u603C",
  \u{61e3}: "\u61D1",
  \u{61e8}: "\u6079",
  \u{61f2}: "\u60E9",
  \u{61f6}: "\u61D2",
  \u{61f7}: "\u6000",
  \u{61f8}: "\u60AC",
  \u{61fa}: "\u5FCF",
  \u{61fc}: "\u60E7",
  \u{61fe}: "\u6151",
  \u{6200}: "\u604B",
  \u{6207}: "\u6206",
  \u{6209}: "\u94BA",
  \u{6214}: "\u620B",
  \u{6227}: "\u6217",
  \u{6229}: "\u622C",
  \u{6230}: "\u6218",
  \u{6232}: "\u620F",
  \u{6236}: "\u6237",
  \u{6250}: "\u4EC2",
  \u{625e}: "\u634D",
  \u{6271}: "\u63D2",
  \u{627a}: "\u62B5",
  \u{6283}: "\u62DA",
  \u{6294}: "\u62B1",
  \u{62b4}: "\u66F3",
  \u{62cb}: "\u629B",
  \u{62d1}: "\u94B3",
  \u{630c}: "\u683C",
  \u{6336}: "\u5C40",
  \u{633e}: "\u631F",
  \u{6368}: "\u820D",
  \u{636b}: "\u626A",
  \u{6372}: "\u5377",
  \u{6383}: "\u626B",
  \u{6384}: "\u62A1",
  \u{6386}: "\u39CF",
  \u{6397}: "\u631C",
  \u{6399}: "\u6323",
  \u{639b}: "\u6302",
  \u{63a1}: "\u91C7",
  \u{63c0}: "\u62E3",
  \u{63da}: "\u626C",
  \u{63db}: "\u6362",
  \u{63ee}: "\u6325",
  \u{63f9}: "\u80CC",
  \u{6406}: "\u6784",
  \u{640d}: "\u635F",
  \u{6416}: "\u6447",
  \u{6417}: "\u6363",
  \u{641f}: "\u64C0",
  \u{6425}: "\u6376",
  \u{6428}: "\u6253",
  \u{642f}: "\u638F",
  \u{6436}: "\u62A2",
  \u{643e}: "\u69A8",
  \u{6440}: "\u6342",
  \u{6443}: "\u625B",
  \u{6451}: "\u63B4",
  \u{645c}: "\u63BC",
  \u{645f}: "\u6402",
  \u{646f}: "\u631A",
  \u{6473}: "\u62A0",
  \u{6476}: "\u629F",
  \u{647b}: "\u63BA",
  \u{6488}: "\u635E",
  \u{648f}: "\u6326",
  \u{6490}: "\u6491",
  \u{6493}: "\u6320",
  \u{649a}: "\u62C8",
  \u{649f}: "\u6322",
  \u{64a2}: "\u63B8",
  \u{64a3}: "\u63B8",
  \u{64a5}: "\u62E8",
  \u{64a6}: "\u626F",
  \u{64ab}: "\u629A",
  \u{64b2}: "\u6251",
  \u{64b3}: "\u63FF",
  \u{64bb}: "\u631E",
  \u{64be}: "\u631D",
  \u{64bf}: "\u6361",
  \u{64c1}: "\u62E5",
  \u{64c4}: "\u63B3",
  \u{64c7}: "\u62E9",
  \u{64ca}: "\u51FB",
  \u{64cb}: "\u6321",
  \u{64d3}: "\u39DF",
  \u{64d4}: "\u62C5",
  \u{64da}: "\u636E",
  \u{64e0}: "\u6324",
  \u{64e1}: "\u62AC",
  \u{64e3}: "\u6363",
  \u{64ec}: "\u62DF",
  \u{64ef}: "\u6448",
  \u{64f0}: "\u62E7",
  \u{64f1}: "\u6401",
  \u{64f2}: "\u63B7",
  \u{64f4}: "\u6269",
  \u{64f7}: "\u64B7",
  \u{64fa}: "\u6446",
  \u{64fb}: "\u64DE",
  \u{64fc}: "\u64B8",
  \u{64fe}: "\u6270",
  \u{6504}: "\u6445",
  \u{6506}: "\u64B5",
  \u{650f}: "\u62E2",
  \u{6514}: "\u62E6",
  \u{6516}: "\u6484",
  \u{6519}: "\u6400",
  \u{651b}: "\u64BA",
  \u{651c}: "\u643A",
  \u{651d}: "\u6444",
  \u{6522}: "\u6512",
  \u{6523}: "\u631B",
  \u{6524}: "\u644A",
  \u{652a}: "\u6405",
  \u{652c}: "\u63FD",
  \u{6537}: "\u8003",
  \u{6557}: "\u8D25",
  \u{6558}: "\u53D9",
  \u{6575}: "\u654C",
  \u{6578}: "\u6570",
  \u{6582}: "\u655B",
  \u{6583}: "\u6BD9",
  \u{6595}: "\u6593",
  \u{65ac}: "\u65A9",
  \u{65b7}: "\u65AD",
  \u{65bc}: "\u4E8E",
  \u{65c2}: "\u65D7",
  \u{65db}: "\u5E61",
  \u{6607}: "\u5347",
  \u{6642}: "\u65F6",
  \u{6649}: "\u664B",
  \u{665d}: "\u663C",
  \u{665e}: "\u66E6",
  \u{6662}: "\u6670",
  \u{6673}: "\u6670",
  \u{667b}: "\u6697",
  \u{6688}: "\u6655",
  \u{6689}: "\u6656",
  \u{6698}: "\u9633",
  \u{66a2}: "\u7545",
  \u{66ab}: "\u6682",
  \u{66b1}: "\u6635",
  \u{66b8}: "\u4E86",
  \u{66c4}: "\u6654",
  \u{66c6}: "\u5386",
  \u{66c7}: "\u6619",
  \u{66c9}: "\u6653",
  \u{66cf}: "\u5411",
  \u{66d6}: "\u66A7",
  \u{66e0}: "\u65F7",
  \u{66e8}: "\u663D",
  \u{66ec}: "\u6652",
  \u{66f8}: "\u4E66",
  \u{6703}: "\u4F1A",
  \u{6722}: "\u671B",
  \u{6727}: "\u80E7",
  \u{672e}: "\u672F",
  \u{6747}: "\u572C",
  \u{6771}: "\u4E1C",
  \u{67b4}: "\u62D0",
  \u{67f5}: "\u6805",
  \u{67fa}: "\u62D0",
  \u{6812}: "\u65EC",
  \u{686e}: "\u676F",
  \u{687f}: "\u6746",
  \u{6894}: "\u6800",
  \u{6898}: "\u67A7",
  \u{689d}: "\u6761",
  \u{689f}: "\u67AD",
  \u{68b1}: "\u6346",
  \u{68c4}: "\u5F03",
  \u{68d6}: "\u67A8",
  \u{68d7}: "\u67A3",
  \u{68df}: "\u680B",
  \u{68e1}: "\u3B4E",
  \u{68e7}: "\u6808",
  \u{68f2}: "\u6816",
  \u{690f}: "\u6860",
  \u{6944}: "\u533E",
  \u{694a}: "\u6768",
  \u{6953}: "\u67AB",
  \u{6959}: "\u8302",
  \u{695c}: "\u80E1",
  \u{6968}: "\u6862",
  \u{696d}: "\u4E1A",
  \u{6975}: "\u6781",
  \u{69a6}: "\u5E72",
  \u{69aa}: "\u6769",
  \u{69ae}: "\u8363",
  \u{69bf}: "\u6864",
  \u{69c3}: "\u76D8",
  \u{69cb}: "\u6784",
  \u{69cd}: "\u67AA",
  \u{69d3}: "\u6760",
  \u{69e7}: "\u6920",
  \u{69e8}: "\u6901",
  \u{69f3}: "\u6868",
  \u{6a01}: "\u6869",
  \u{6a02}: "\u4E50",
  \u{6a05}: "\u679E",
  \u{6a11}: "\u6881",
  \u{6a13}: "\u697C",
  \u{6a19}: "\u6807",
  \u{6a1e}: "\u67A2",
  \u{6a23}: "\u6837",
  \u{6a38}: "\u6734",
  \u{6a39}: "\u6811",
  \u{6a3a}: "\u6866",
  \u{6a48}: "\u6861",
  \u{6a4b}: "\u6865",
  \u{6a5f}: "\u673A",
  \u{6a62}: "\u692D",
  \u{6a66}: "\u5E62",
  \u{6a6b}: "\u6A2A",
  \u{6a81}: "\u6AA9",
  \u{6a89}: "\u67FD",
  \u{6a94}: "\u6863",
  \u{6a9c}: "\u6867",
  \u{6a9f}: "\u69DA",
  \u{6aa2}: "\u68C0",
  \u{6aa3}: "\u6A2F",
  \u{6aaf}: "\u53F0",
  \u{6ab3}: "\u69DF",
  \u{6ab8}: "\u67E0",
  \u{6abb}: "\u69DB",
  \u{6ac2}: "\u68F9",
  \u{6ac3}: "\u67DC",
  \u{6ad0}: "\u7D2F",
  \u{6ad3}: "\u6A79",
  \u{6ada}: "\u6988",
  \u{6adb}: "\u6809",
  \u{6add}: "\u691F",
  \u{6ade}: "\u6A7C",
  \u{6adf}: "\u680E",
  \u{6ae5}: "\u6A71",
  \u{6ae7}: "\u69E0",
  \u{6ae8}: "\u680C",
  \u{6aea}: "\u67A5",
  \u{6aeb}: "\u6A65",
  \u{6aec}: "\u6987",
  \u{6af3}: "\u680A",
  \u{6af8}: "\u6989",
  \u{6afa}: "\u68C2",
  \u{6afb}: "\u6A31",
  \u{6b04}: "\u680F",
  \u{6b0a}: "\u6743",
  \u{6b0f}: "\u6924",
  \u{6b12}: "\u683E",
  \u{6b16}: "\u6984",
  \u{6b1e}: "\u68C2",
  \u{6b38}: "\u5509",
  \u{6b3d}: "\u94A6",
  \u{6b4e}: "\u53F9",
  \u{6b50}: "\u6B27",
  \u{6b5f}: "\u6B24",
  \u{6b61}: "\u6B22",
  \u{6b72}: "\u5C81",
  \u{6b77}: "\u5386",
  \u{6b78}: "\u5F52",
  \u{6b7f}: "\u6B81",
  \u{6b80}: "\u592D",
  \u{6b98}: "\u6B8B",
  \u{6b9e}: "\u6B92",
  \u{6ba4}: "\u6B87",
  \u{6bab}: "\u6B9A",
  \u{6bad}: "\u50F5",
  \u{6bae}: "\u6B93",
  \u{6baf}: "\u6BA1",
  \u{6bb2}: "\u6B7C",
  \u{6bba}: "\u6740",
  \u{6bbc}: "\u58F3",
  \u{6bbd}: "\u80B4",
  \u{6bc0}: "\u6BC1",
  \u{6bc6}: "\u6BB4",
  \u{6bcc}: "\u6BCB",
  \u{6bd8}: "\u6BD7",
  \u{6bec}: "\u7403",
  \u{6bff}: "\u6BF5",
  \u{6c08}: "\u6BE1",
  \u{6c0c}: "\u6C07",
  \u{6c23}: "\u6C14",
  \u{6c2b}: "\u6C22",
  \u{6c2c}: "\u6C29",
  \u{6c33}: "\u6C32",
  \u{6c3e}: "\u6CDB",
  \u{6c4d}: "\u4E38",
  \u{6c4e}: "\u6CDB",
  \u{6c59}: "\u6C61",
  \u{6c7a}: "\u51B3",
  \u{6c8d}: "\u51B1",
  \u{6c92}: "\u6CA1",
  \u{6c96}: "\u51B2",
  \u{6cc1}: "\u51B5",
  \u{6cdd}: "\u6EAF",
  \u{6d1f}: "\u6D95",
  \u{6d29}: "\u6CC4",
  \u{6d36}: "\u6C79",
  \u{6d6c}: "\u91CC",
  \u{6d79}: "\u6D43",
  \u{6d87}: "\u6CFE",
  \u{6dbc}: "\u51C9",
  \u{6dd2}: "\u51C4",
  \u{6dda}: "\u6CEA",
  \u{6de5}: "\u6E0C",
  \u{6de8}: "\u51C0",
  \u{6dea}: "\u6CA6",
  \u{6df5}: "\u6E0A",
  \u{6df6}: "\u6D9E",
  \u{6dfa}: "\u6D45",
  \u{6e19}: "\u6DA3",
  \u{6e1b}: "\u51CF",
  \u{6e22}: "\u6CA8",
  \u{6e26}: "\u6DA1",
  \u{6e2c}: "\u6D4B",
  \u{6e3e}: "\u6D51",
  \u{6e4a}: "\u51D1",
  \u{6e5e}: "\u6D48",
  \u{6e63}: "\u95F5",
  \u{6e67}: "\u6D8C",
  \u{6e6f}: "\u6C64",
  \u{6e88}: "\u6CA9",
  \u{6e96}: "\u51C6",
  \u{6e9d}: "\u6C9F",
  \u{6eab}: "\u6E29",
  \u{6eae}: "\u6D49",
  \u{6eb3}: "\u6DA2",
  \u{6ebc}: "\u6E7F",
  \u{6ec4}: "\u6CA7",
  \u{6ec5}: "\u706D",
  \u{6ecc}: "\u6DA4",
  \u{6ece}: "\u8365",
  \u{6eec}: "\u6CAA",
  \u{6eef}: "\u6EDE",
  \u{6ef2}: "\u6E17",
  \u{6ef7}: "\u5364",
  \u{6ef8}: "\u6D52",
  \u{6efb}: "\u6D50",
  \u{6efe}: "\u6EDA",
  \u{6eff}: "\u6EE1",
  \u{6f01}: "\u6E14",
  \u{6f0a}: "\u6E87",
  \u{6f1a}: "\u6CA4",
  \u{6f22}: "\u6C49",
  \u{6f23}: "\u6D9F",
  \u{6f2c}: "\u6E0D",
  \u{6f32}: "\u6DA8",
  \u{6f35}: "\u6E86",
  \u{6f38}: "\u6E10",
  \u{6f3f}: "\u6D46",
  \u{6f41}: "\u988D",
  \u{6f51}: "\u6CFC",
  \u{6f54}: "\u6D01",
  \u{6f5b}: "\u6F5C",
  \u{6f5f}: "\u8204",
  \u{6f64}: "\u6DA6",
  \u{6f6f}: "\u6D54",
  \u{6f70}: "\u6E83",
  \u{6f77}: "\u6ED7",
  \u{6f7f}: "\u6DA0",
  \u{6f80}: "\u6DA9",
  \u{6f82}: "\u6F84",
  \u{6f86}: "\u6D47",
  \u{6f87}: "\u6D9D",
  \u{6f94}: "\u6D69",
  \u{6f97}: "\u6DA7",
  \u{6fa0}: "\u6E11",
  \u{6fa4}: "\u6CFD",
  \u{6fa6}: "\u6EEA",
  \u{6fa9}: "\u6CF6",
  \u{6fae}: "\u6D4D",
  \u{6fb1}: "\u6DC0",
  \u{6fbe}: "\u3CE0",
  \u{6fc1}: "\u6D4A",
  \u{6fc3}: "\u6D53",
  \u{6fd5}: "\u6E7F",
  \u{6fd8}: "\u6CDE",
  \u{6fdb}: "\u8499",
  \u{6fdc}: "\u6D55",
  \u{6fdf}: "\u6D4E",
  \u{6fe4}: "\u6D9B",
  \u{6feb}: "\u6EE5",
  \u{6fec}: "\u6D5A",
  \u{6ff0}: "\u6F4D",
  \u{6ff1}: "\u6EE8",
  \u{6ffa}: "\u6E85",
  \u{6ffc}: "\u6CFA",
  \u{6ffe}: "\u6EE4",
  \u{7001}: "\u6F3E",
  \u{7005}: "\u6EE2",
  \u{7006}: "\u6E0E",
  \u{7009}: "\u6CFB",
  \u{700b}: "\u6C88",
  \u{700f}: "\u6D4F",
  \u{7015}: "\u6FD2",
  \u{7018}: "\u6CF8",
  \u{701d}: "\u6CA5",
  \u{701f}: "\u6F47",
  \u{7020}: "\u6F46",
  \u{7026}: "\u6F74",
  \u{7027}: "\u6CF7",
  \u{7028}: "\u6FD1",
  \u{7030}: "\u5F25",
  \u{7032}: "\u6F4B",
  \u{703e}: "\u6F9C",
  \u{7043}: "\u6CA3",
  \u{7044}: "\u6EE0",
  \u{7051}: "\u6D12",
  \u{7055}: "\u6F13",
  \u{7058}: "\u6EE9",
  \u{705d}: "\u704F",
  \u{7063}: "\u6E7E",
  \u{7064}: "\u6EE6",
  \u{7069}: "\u6EDF",
  \u{707d}: "\u707E",
  \u{70a4}: "\u7167",
  \u{70b0}: "\u70AE",
  \u{70ba}: "\u4E3A",
  \u{70cf}: "\u4E4C",
  \u{70f4}: "\u70C3",
  \u{7121}: "\u65E0",
  \u{7149}: "\u70BC",
  \u{7152}: "\u709C",
  \u{7156}: "\u6696",
  \u{7159}: "\u70DF",
  \u{7162}: "\u8315",
  \u{7165}: "\u7115",
  \u{7169}: "\u70E6",
  \u{716c}: "\u7080",
  \u{7192}: "\u8367",
  \u{7197}: "\u709D",
  \u{71b1}: "\u70ED",
  \u{71be}: "\u70BD",
  \u{71c1}: "\u70E8",
  \u{71c4}: "\u7130",
  \u{71c8}: "\u706F",
  \u{71c9}: "\u7096",
  \u{71d0}: "\u78F7",
  \u{71d2}: "\u70E7",
  \u{71d9}: "\u70EB",
  \u{71dc}: "\u7116",
  \u{71df}: "\u8425",
  \u{71e6}: "\u707F",
  \u{71ec}: "\u6BC1",
  \u{71ed}: "\u70DB",
  \u{71f4}: "\u70E9",
  \u{71fb}: "\u718F",
  \u{71fc}: "\u70EC",
  \u{71fe}: "\u7118",
  \u{71ff}: "\u8000",
  \u{720d}: "\u70C1",
  \u{7210}: "\u7089",
  \u{721b}: "\u70C2",
  \u{722d}: "\u4E89",
  \u{7232}: "\u4E3A",
  \u{723a}: "\u7237",
  \u{723e}: "\u5C14",
  \u{7246}: "\u5899",
  \u{7258}: "\u724D",
  \u{7260}: "\u5B83",
  \u{7274}: "\u62B5",
  \u{727d}: "\u7275",
  \u{7296}: "\u8366",
  \u{729b}: "\u7266",
  \u{72a2}: "\u728A",
  \u{72a7}: "\u727A",
  \u{72c0}: "\u72B6",
  \u{72da}: "\u65E6",
  \u{72f9}: "\u72ED",
  \u{72fd}: "\u72C8",
  \u{7319}: "\u72F0",
  \u{7336}: "\u72B9",
  \u{733b}: "\u72F2",
  \u{7341}: "\u72B8",
  \u{7343}: "\u5446",
  \u{7344}: "\u72F1",
  \u{7345}: "\u72EE",
  \u{734e}: "\u5956",
  \u{7368}: "\u72EC",
  \u{736a}: "\u72EF",
  \u{736b}: "\u7303",
  \u{736e}: "\u72DD",
  \u{7370}: "\u72DE",
  \u{7372}: "\u83B7",
  \u{7375}: "\u730E",
  \u{7377}: "\u72B7",
  \u{7378}: "\u517D",
  \u{737a}: "\u736D",
  \u{737b}: "\u732E",
  \u{737c}: "\u7315",
  \u{7380}: "\u7321",
  \u{7385}: "\u5999",
  \u{7386}: "\u5179",
  \u{73a8}: "\u73CF",
  \u{73ea}: "\u572D",
  \u{73ee}: "\u4F69",
  \u{73fe}: "\u73B0",
  \u{7431}: "\u96D5",
  \u{743a}: "\u73D0",
  \u{743f}: "\u73F2",
  \u{744b}: "\u73AE",
  \u{7463}: "\u7410",
  \u{7464}: "\u7476",
  \u{7469}: "\u83B9",
  \u{746a}: "\u739B",
  \u{746f}: "\u7405",
  \u{7472}: "\u73B1",
  \u{7489}: "\u740F",
  \u{74a1}: "\u740E",
  \u{74a3}: "\u7391",
  \u{74a6}: "\u7477",
  \u{74b0}: "\u73AF",
  \u{74bd}: "\u73BA",
  \u{74bf}: "\u7487",
  \u{74ca}: "\u743C",
  \u{74cf}: "\u73D1",
  \u{74d4}: "\u748E",
  \u{74d6}: "\u9576",
  \u{74da}: "\u74D2",
  \u{750c}: "\u74EF",
  \u{7515}: "\u74EE",
  \u{7522}: "\u4EA7",
  \u{7523}: "\u4EA7",
  \u{7526}: "\u82CF",
  \u{752a}: "\u89D2",
  \u{755d}: "\u4EA9",
  \u{7562}: "\u6BD5",
  \u{756b}: "\u753B",
  \u{756c}: "\u7572",
  \u{7570}: "\u5F02",
  \u{7576}: "\u5F53",
  \u{7587}: "\u7574",
  \u{758a}: "\u53E0",
  \u{75bf}: "\u75F1",
  \u{75d9}: "\u75C9",
  \u{75e0}: "\u9178",
  \u{75f2}: "\u9EBB",
  \u{75f3}: "\u9EBB",
  \u{75fa}: "\u75F9",
  \u{75fe}: "\u75B4",
  \u{7602}: "\u75D6",
  \u{7609}: "\u6108",
  \u{760b}: "\u75AF",
  \u{760d}: "\u75A1",
  \u{7613}: "\u75EA",
  \u{761e}: "\u7617",
  \u{7621}: "\u75AE",
  \u{7627}: "\u759F",
  \u{763a}: "\u7618",
  \u{763b}: "\u7618",
  \u{7642}: "\u7597",
  \u{7646}: "\u75E8",
  \u{7647}: "\u75EB",
  \u{7649}: "\u7605",
  \u{7652}: "\u6108",
  \u{7658}: "\u75A0",
  \u{765f}: "\u762A",
  \u{7661}: "\u75F4",
  \u{7662}: "\u75D2",
  \u{7664}: "\u7596",
  \u{7665}: "\u75C7",
  \u{7667}: "\u75AC",
  \u{7669}: "\u765E",
  \u{766c}: "\u7663",
  \u{766d}: "\u763F",
  \u{766e}: "\u763E",
  \u{7670}: "\u75C8",
  \u{7671}: "\u762B",
  \u{7672}: "\u766B",
  \u{767c}: "\u53D1",
  \u{7681}: "\u7682",
  \u{769a}: "\u7691",
  \u{76b0}: "\u75B1",
  \u{76b8}: "\u76B2",
  \u{76ba}: "\u76B1",
  \u{76c3}: "\u676F",
  \u{76dc}: "\u76D7",
  \u{76de}: "\u76CF",
  \u{76e1}: "\u5C3D",
  \u{76e3}: "\u76D1",
  \u{76e4}: "\u76D8",
  \u{76e7}: "\u5362",
  \u{76ea}: "\u8361",
  \u{7725}: "\u7726",
  \u{773e}: "\u4F17",
  \u{774f}: "\u56F0",
  \u{775c}: "\u7741",
  \u{775e}: "\u7750",
  \u{776a}: "\u777E",
  \u{7787}: "\u772F",
  \u{7798}: "\u770D",
  \u{779c}: "\u4056",
  \u{779e}: "\u7792",
  \u{77bc}: "\u7751",
  \u{77c7}: "\u8499",
  \u{77d3}: "\u772C",
  \u{77da}: "\u77A9",
  \u{77ef}: "\u77EB",
  \u{7832}: "\u70AE",
  \u{7843}: "\u6731",
  \u{7864}: "\u7856",
  \u{7868}: "\u7817",
  \u{786f}: "\u781A",
  \u{7895}: "\u5D0E",
  \u{78a9}: "\u7855",
  \u{78aa}: "\u7827",
  \u{78ad}: "\u7800",
  \u{78b8}: "\u781C",
  \u{78ba}: "\u786E",
  \u{78bc}: "\u7801",
  \u{78d1}: "\u7859",
  \u{78da}: "\u7816",
  \u{78e3}: "\u789C",
  \u{78e7}: "\u789B",
  \u{78ef}: "\u77F6",
  \u{78fd}: "\u7857",
  \u{7904}: "\u785A",
  \u{790e}: "\u7840",
  \u{7919}: "\u788D",
  \u{7926}: "\u77FF",
  \u{792a}: "\u783A",
  \u{792b}: "\u783E",
  \u{792c}: "\u77FE",
  \u{7931}: "\u783B",
  \u{7942}: "\u4ED6",
  \u{7945}: "\u7946",
  \u{7947}: "\u53EA",
  \u{7950}: "\u4F51",
  \u{797c}: "\u88F8",
  \u{797f}: "\u7984",
  \u{798d}: "\u7978",
  \u{798e}: "\u796F",
  \u{7995}: "\u794E",
  \u{79a6}: "\u5FA1",
  \u{79aa}: "\u7985",
  \u{79ae}: "\u793C",
  \u{79b1}: "\u7977",
  \u{79bf}: "\u79C3",
  \u{79c8}: "\u7C7C",
  \u{79cf}: "\u8017",
  \u{7a05}: "\u7A0E",
  \u{7a08}: "\u79C6",
  \u{7a1c}: "\u68F1",
  \u{7a1f}: "\u7980",
  \u{7a28}: "\u6241",
  \u{7a2e}: "\u79CD",
  \u{7a31}: "\u79F0",
  \u{7a40}: "\u8C37",
  \u{7a47}: "\u415F",
  \u{7a4c}: "\u7A23",
  \u{7a4d}: "\u79EF",
  \u{7a4e}: "\u9896",
  \u{7a61}: "\u7A51",
  \u{7a62}: "\u79FD",
  \u{7a68}: "\u9893",
  \u{7a69}: "\u7A33",
  \u{7a6b}: "\u83B7",
  \u{7aa9}: "\u7A9D",
  \u{7aaa}: "\u6D3C",
  \u{7aae}: "\u7A77",
  \u{7aaf}: "\u7A91",
  \u{7ab5}: "\u7A8E",
  \u{7ab6}: "\u7AAD",
  \u{7aba}: "\u7AA5",
  \u{7ac4}: "\u7A9C",
  \u{7ac5}: "\u7A8D",
  \u{7ac7}: "\u7AA6",
  \u{7aca}: "\u7A83",
  \u{7af6}: "\u7ADE",
  \u{7b3b}: "\u7B47",
  \u{7b46}: "\u7B14",
  \u{7b4d}: "\u7B0B",
  \u{7b67}: "\u7B15",
  \u{7b74}: "\u7B56",
  \u{7b84}: "\u7B85",
  \u{7b87}: "\u4E2A",
  \u{7b8b}: "\u7B3A",
  \u{7b8f}: "\u7B5D",
  \u{7ba0}: "\u68F0",
  \u{7bc0}: "\u8282",
  \u{7bc4}: "\u8303",
  \u{7bc9}: "\u7B51",
  \u{7bcb}: "\u7BA7",
  \u{7bdb}: "\u7BAC",
  \u{7be0}: "\u7B71",
  \u{7be4}: "\u7B03",
  \u{7be9}: "\u7B5B",
  \u{7bf2}: "\u5F57",
  \u{7bf3}: "\u7B5A",
  \u{7c00}: "\u7BA6",
  \u{7c0d}: "\u7BD3",
  \u{7c11}: "\u84D1",
  \u{7c1e}: "\u7BAA",
  \u{7c21}: "\u7B80",
  \u{7c23}: "\u7BD1",
  \u{7c2b}: "\u7BAB",
  \u{7c37}: "\u6A90",
  \u{7c3d}: "\u7B7E",
  \u{7c3e}: "\u5E18",
  \u{7c43}: "\u7BEE",
  \u{7c4c}: "\u7B79",
  \u{7c50}: "\u85E4",
  \u{7c59}: "\u7B93",
  \u{7c5c}: "\u7BA8",
  \u{7c5f}: "\u7C41",
  \u{7c60}: "\u7B3C",
  \u{7c64}: "\u7B7E",
  \u{7c65}: "\u9FA0",
  \u{7c69}: "\u7B3E",
  \u{7c6a}: "\u7C16",
  \u{7c6c}: "\u7BF1",
  \u{7c6e}: "\u7BA9",
  \u{7c72}: "\u5401",
  \u{7ca7}: "\u5986",
  \u{7cb5}: "\u7CA4",
  \u{7cdd}: "\u7CC1",
  \u{7cde}: "\u7CAA",
  \u{7ce7}: "\u7CAE",
  \u{7cf0}: "\u56E2",
  \u{7cf2}: "\u7C9D",
  \u{7cf4}: "\u7C74",
  \u{7cf6}: "\u7C9C",
  \u{7cfe}: "\u7EA0",
  \u{7d00}: "\u7EAA",
  \u{7d02}: "\u7EA3",
  \u{7d04}: "\u7EA6",
  \u{7d05}: "\u7EA2",
  \u{7d06}: "\u7EA1",
  \u{7d07}: "\u7EA5",
  \u{7d08}: "\u7EA8",
  \u{7d09}: "\u7EAB",
  \u{7d0b}: "\u7EB9",
  \u{7d0d}: "\u7EB3",
  \u{7d10}: "\u7EBD",
  \u{7d13}: "\u7EBE",
  \u{7d14}: "\u7EAF",
  \u{7d15}: "\u7EB0",
  \u{7d16}: "\u7EBC",
  \u{7d17}: "\u7EB1",
  \u{7d18}: "\u7EAE",
  \u{7d19}: "\u7EB8",
  \u{7d1a}: "\u7EA7",
  \u{7d1b}: "\u7EB7",
  \u{7d1c}: "\u7EAD",
  \u{7d1d}: "\u7EB4",
  \u{7d21}: "\u7EBA",
  \u{7d2c}: "\u4337",
  \u{7d2e}: "\u624E",
  \u{7d30}: "\u7EC6",
  \u{7d31}: "\u7EC2",
  \u{7d32}: "\u7EC1",
  \u{7d33}: "\u7EC5",
  \u{7d39}: "\u7ECD",
  \u{7d3a}: "\u7EC0",
  \u{7d3c}: "\u7ECB",
  \u{7d3f}: "\u7ED0",
  \u{7d40}: "\u7ECC",
  \u{7d42}: "\u7EC8",
  \u{7d43}: "\u5F26",
  \u{7d44}: "\u7EC4",
  \u{7d46}: "\u7ECA",
  \u{7d4e}: "\u7ED7",
  \u{7d50}: "\u7ED3",
  \u{7d55}: "\u7EDD",
  \u{7d5b}: "\u7EE6",
  \u{7d5d}: "\u7ED4",
  \u{7d5e}: "\u7EDE",
  \u{7d61}: "\u7EDC",
  \u{7d62}: "\u7EDA",
  \u{7d66}: "\u7ED9",
  \u{7d68}: "\u7ED2",
  \u{7d70}: "\u7ED6",
  \u{7d71}: "\u7EDF",
  \u{7d72}: "\u4E1D",
  \u{7d73}: "\u7EDB",
  \u{7d79}: "\u7EE2",
  \u{7d81}: "\u7ED1",
  \u{7d83}: "\u7EE1",
  \u{7d86}: "\u7EE0",
  \u{7d88}: "\u7EE8",
  \u{7d8f}: "\u7EE5",
  \u{7d91}: "\u6346",
  \u{7d93}: "\u7ECF",
  \u{7d9c}: "\u7EFC",
  \u{7d9e}: "\u7F0D",
  \u{7da0}: "\u7EFF",
  \u{7da2}: "\u7EF8",
  \u{7da3}: "\u7EFB",
  \u{7dab}: "\u7EBF",
  \u{7dac}: "\u7EF6",
  \u{7dad}: "\u7EF4",
  \u{7db0}: "\u7EFE",
  \u{7db1}: "\u7EB2",
  \u{7db2}: "\u7F51",
  \u{7db4}: "\u7F00",
  \u{7db5}: "\u5F69",
  \u{7db8}: "\u7EB6",
  \u{7db9}: "\u7EFA",
  \u{7dba}: "\u7EEE",
  \u{7dbb}: "\u7EFD",
  \u{7dbd}: "\u7EF0",
  \u{7dbe}: "\u7EEB",
  \u{7dbf}: "\u7EF5",
  \u{7dc4}: "\u7EF2",
  \u{7dc7}: "\u7F01",
  \u{7dca}: "\u7D27",
  \u{7dcb}: "\u7EEF",
  \u{7dd2}: "\u7EEA",
  \u{7dd4}: "\u7EF1",
  \u{7dd7}: "\u7F03",
  \u{7dd8}: "\u7F04",
  \u{7dd9}: "\u7F02",
  \u{7dda}: "\u7EBF",
  \u{7ddd}: "\u7F09",
  \u{7dde}: "\u7F0E",
  \u{7de0}: "\u7F14",
  \u{7de1}: "\u7F17",
  \u{7de3}: "\u7F18",
  \u{7de6}: "\u7F0C",
  \u{7de8}: "\u7F16",
  \u{7de9}: "\u7F13",
  \u{7dec}: "\u7F05",
  \u{7def}: "\u7EAC",
  \u{7df1}: "\u7F11",
  \u{7df2}: "\u7F08",
  \u{7df4}: "\u7EC3",
  \u{7df6}: "\u7F0F",
  \u{7df9}: "\u7F07",
  \u{7dfb}: "\u81F4",
  \u{7e08}: "\u8426",
  \u{7e09}: "\u7F19",
  \u{7e0a}: "\u7F22",
  \u{7e0b}: "\u7F12",
  \u{7e10}: "\u7EC9",
  \u{7e11}: "\u7F23",
  \u{7e15}: "\u7F0A",
  \u{7e17}: "\u7F1E",
  \u{7e1a}: "\u7EE6",
  \u{7e1b}: "\u7F1A",
  \u{7e1d}: "\u7F1C",
  \u{7e1e}: "\u7F1F",
  \u{7e1f}: "\u7F1B",
  \u{7e23}: "\u53BF",
  \u{7e2b}: "\u7F1D",
  \u{7e2d}: "\u7F21",
  \u{7e2e}: "\u7F29",
  \u{7e2f}: "\u6F14",
  \u{7e31}: "\u7EB5",
  \u{7e32}: "\u7F27",
  \u{7e33}: "\u7F1A",
  \u{7e34}: "\u7EA4",
  \u{7e35}: "\u7F26",
  \u{7e36}: "\u7D77",
  \u{7e37}: "\u7F15",
  \u{7e39}: "\u7F25",
  \u{7e3d}: "\u603B",
  \u{7e3e}: "\u7EE9",
  \u{7e43}: "\u7EF7",
  \u{7e45}: "\u7F2B",
  \u{7e46}: "\u7F2A",
  \u{7e48}: "\u8941",
  \u{7e52}: "\u7F2F",
  \u{7e54}: "\u7EC7",
  \u{7e55}: "\u7F2E",
  \u{7e59}: "\u7FFB",
  \u{7e5a}: "\u7F2D",
  \u{7e5e}: "\u7ED5",
  \u{7e61}: "\u7EE3",
  \u{7e62}: "\u7F0B",
  \u{7e69}: "\u7EF3",
  \u{7e6a}: "\u7ED8",
  \u{7e6b}: "\u7CFB",
  \u{7e6d}: "\u8327",
  \u{7e6f}: "\u7F33",
  \u{7e70}: "\u7F32",
  \u{7e73}: "\u7F34",
  \u{7e79}: "\u7ECE",
  \u{7e7c}: "\u7EE7",
  \u{7e7d}: "\u7F24",
  \u{7e7e}: "\u7F31",
  \u{7e88}: "\u7F2C",
  \u{7e8a}: "\u7EA9",
  \u{7e8c}: "\u7EED",
  \u{7e8d}: "\u7D2F",
  \u{7e8f}: "\u7F20",
  \u{7e93}: "\u7F28",
  \u{7e94}: "\u624D",
  \u{7e96}: "\u7EA4",
  \u{7e98}: "\u7F35",
  \u{7e9c}: "\u7F06",
  \u{7f3d}: "\u94B5",
  \u{7f3e}: "\u74F6",
  \u{7f48}: "\u575B",
  \u{7f4c}: "\u7F42",
  \u{7f66}: "\u7F58",
  \u{7f70}: "\u7F5A",
  \u{7f75}: "\u9A82",
  \u{7f77}: "\u7F62",
  \u{7f85}: "\u7F57",
  \u{7f86}: "\u7F74",
  \u{7f88}: "\u7F81",
  \u{7f8b}: "\u8288",
  \u{7fa5}: "\u7F9F",
  \u{7fa8}: "\u7FA1",
  \u{7fa9}: "\u4E49",
  \u{7fb6}: "\u81BB",
  \u{7fd2}: "\u4E60",
  \u{7fec}: "\u7FDA",
  \u{7ff9}: "\u7FD8",
  \u{8011}: "\u7AEF",
  \u{8021}: "\u52A9",
  \u{8024}: "\u85C9",
  \u{802c}: "\u8027",
  \u{802e}: "\u8022",
  \u{8056}: "\u5723",
  \u{805e}: "\u95FB",
  \u{806f}: "\u8054",
  \u{8070}: "\u806A",
  \u{8072}: "\u58F0",
  \u{8073}: "\u8038",
  \u{8075}: "\u8069",
  \u{8076}: "\u8042",
  \u{8077}: "\u804C",
  \u{8079}: "\u804D",
  \u{807d}: "\u542C",
  \u{807e}: "\u804B",
  \u{8085}: "\u8083",
  \u{808f}: "\u64CD",
  \u{8090}: "\u80F3",
  \u{80c7}: "\u80BA",
  \u{80ca}: "\u6710",
  \u{8105}: "\u80C1",
  \u{8108}: "\u8109",
  \u{811b}: "\u80EB",
  \u{8123}: "\u5507",
  \u{8129}: "\u4FEE",
  \u{812b}: "\u8131",
  \u{8139}: "\u80C0",
  \u{814e}: "\u80BE",
  \u{8156}: "\u80E8",
  \u{8161}: "\u8136",
  \u{8166}: "\u8111",
  \u{816b}: "\u80BF",
  \u{8173}: "\u811A",
  \u{8178}: "\u80A0",
  \u{8183}: "\u817D",
  \u{8186}: "\u55C9",
  \u{8195}: "\u8158",
  \u{819a}: "\u80A4",
  \u{819e}: "\u43DD",
  \u{81a0}: "\u80F6",
  \u{81a9}: "\u817B",
  \u{81bd}: "\u80C6",
  \u{81be}: "\u810D",
  \u{81bf}: "\u8113",
  \u{81c9}: "\u8138",
  \u{81cd}: "\u8110",
  \u{81cf}: "\u8191",
  \u{81d5}: "\u8198",
  \u{81d8}: "\u814A",
  \u{81d9}: "\u80ED",
  \u{81da}: "\u80EA",
  \u{81df}: "\u810F",
  \u{81e0}: "\u8114",
  \u{81e2}: "\u81DC",
  \u{81e5}: "\u5367",
  \u{81e8}: "\u4E34",
  \u{81fa}: "\u53F0",
  \u{8207}: "\u4E0E",
  \u{8208}: "\u5174",
  \u{8209}: "\u4E3E",
  \u{820a}: "\u65E7",
  \u{820b}: "\u8845",
  \u{8216}: "\u94FA",
  \u{8259}: "\u8231",
  \u{8263}: "\u6A79",
  \u{8264}: "\u8223",
  \u{8266}: "\u8230",
  \u{826b}: "\u823B",
  \u{8271}: "\u8270",
  \u{8277}: "\u8273",
  \u{8278}: "\u8279",
  \u{82bb}: "\u520D",
  \u{82e7}: "\u82CE",
  \u{82fa}: "\u8393",
  \u{830d}: "\u82DF",
  \u{8332}: "\u5179",
  \u{8345}: "\u7B54",
  \u{834a}: "\u8346",
  \u{8373}: "\u8C46",
  \u{838a}: "\u5E84",
  \u{8396}: "\u830E",
  \u{83a2}: "\u835A",
  \u{83a7}: "\u82CB",
  \u{83eb}: "\u5807",
  \u{83ef}: "\u534E",
  \u{83f4}: "\u5EB5",
  \u{8407}: "\u82CC",
  \u{840a}: "\u83B1",
  \u{842c}: "\u4E07",
  \u{8435}: "\u83B4",
  \u{8449}: "\u53F6",
  \u{8452}: "\u836D",
  \u{8457}: "\u7740",
  \u{8464}: "\u836E",
  \u{8466}: "\u82C7",
  \u{846f}: "\u836F",
  \u{8477}: "\u8364",
  \u{8490}: "\u641C",
  \u{8494}: "\u83B3",
  \u{849e}: "\u8385",
  \u{84bc}: "\u82CD",
  \u{84c0}: "\u836A",
  \u{84c6}: "\u5E2D",
  \u{84cb}: "\u76D6",
  \u{84ee}: "\u83B2",
  \u{84ef}: "\u82C1",
  \u{84f4}: "\u83BC",
  \u{84fd}: "\u835C",
  \u{8506}: "\u83F1",
  \u{8514}: "\u535C",
  \u{851e}: "\u848C",
  \u{8523}: "\u848B",
  \u{8525}: "\u8471",
  \u{8526}: "\u8311",
  \u{852d}: "\u836B",
  \u{8541}: "\u8368",
  \u{8546}: "\u8487",
  \u{854e}: "\u835E",
  \u{8552}: "\u836C",
  \u{8555}: "\u83B8",
  \u{8558}: "\u835B",
  \u{8562}: "\u8489",
  \u{8569}: "\u8361",
  \u{856a}: "\u829C",
  \u{856d}: "\u8427",
  \u{8577}: "\u84E3",
  \u{8588}: "\u835F",
  \u{858a}: "\u84DF",
  \u{858c}: "\u8297",
  \u{8591}: "\u59DC",
  \u{8594}: "\u8537",
  \u{8599}: "\u5243",
  \u{859f}: "\u83B6",
  \u{85a6}: "\u8350",
  \u{85a9}: "\u8428",
  \u{85ba}: "\u8360",
  \u{85cd}: "\u84DD",
  \u{85ce}: "\u8369",
  \u{85dd}: "\u827A",
  \u{85e5}: "\u836F",
  \u{85ea}: "\u85AE",
  \u{85ed}: "\u44D6",
  \u{85f6}: "\u82C8",
  \u{85f7}: "\u85AF",
  \u{85f9}: "\u853C",
  \u{85fa}: "\u853A",
  \u{8600}: "\u841A",
  \u{8604}: "\u8572",
  \u{8606}: "\u82A6",
  \u{8607}: "\u82CF",
  \u{860a}: "\u8574",
  \u{860b}: "\u82F9",
  \u{8617}: "\u8616",
  \u{861a}: "\u85D3",
  \u{861e}: "\u8539",
  \u{8622}: "\u830F",
  \u{862d}: "\u5170",
  \u{863a}: "\u84E0",
  \u{863f}: "\u841D",
  \u{8655}: "\u5904",
  \u{8656}: "\u547C",
  \u{865b}: "\u865A",
  \u{865c}: "\u864F",
  \u{865f}: "\u53F7",
  \u{8667}: "\u4E8F",
  \u{866f}: "\u866C",
  \u{86fa}: "\u86F1",
  \u{86fb}: "\u8715",
  \u{8706}: "\u86AC",
  \u{873a}: "\u9713",
  \u{8755}: "\u8680",
  \u{875f}: "\u732C",
  \u{8766}: "\u867E",
  \u{8768}: "\u8671",
  \u{8778}: "\u8717",
  \u{8784}: "\u86F3",
  \u{879e}: "\u8682",
  \u{87a2}: "\u8424",
  \u{87bb}: "\u877C",
  \u{87c4}: "\u86F0",
  \u{87c8}: "\u8748",
  \u{87ce}: "\u87A8",
  \u{87e3}: "\u866E",
  \u{87ec}: "\u8749",
  \u{87ef}: "\u86F2",
  \u{87f2}: "\u866B",
  \u{87f6}: "\u86CF",
  \u{87fa}: "\u87EE",
  \u{87fb}: "\u8681",
  \u{8805}: "\u8747",
  \u{8806}: "\u867F",
  \u{880d}: "\u874E",
  \u{8810}: "\u86F4",
  \u{8811}: "\u877E",
  \u{8814}: "\u869D",
  \u{881f}: "\u8721",
  \u{8823}: "\u86CE",
  \u{8828}: "\u87CF",
  \u{8831}: "\u86CA",
  \u{8836}: "\u8695",
  \u{8837}: "\u883C",
  \u{883b}: "\u86EE",
  \u{8846}: "\u4F17",
  \u{884a}: "\u8511",
  \u{8852}: "\u70AB",
  \u{8853}: "\u672F",
  \u{885a}: "\u80E1",
  \u{885b}: "\u536B",
  \u{885d}: "\u51B2",
  \u{8879}: "\u53EA",
  \u{889e}: "\u886E",
  \u{88aa}: "\u795B",
  \u{88ca}: "\u8885",
  \u{88cf}: "\u91CC",
  \u{88dc}: "\u8865",
  \u{88dd}: "\u88C5",
  \u{88e1}: "\u91CC",
  \u{88fd}: "\u5236",
  \u{8907}: "\u590D",
  \u{890e}: "\u8896",
  \u{8932}: "\u88E4",
  \u{8933}: "\u88E2",
  \u{8938}: "\u891B",
  \u{893b}: "\u4EB5",
  \u{8949}: "\u88E5",
  \u{8956}: "\u8884",
  \u{895d}: "\u88E3",
  \u{8960}: "\u88C6",
  \u{8964}: "\u8934",
  \u{896a}: "\u889C",
  \u{896c}: "\u6446",
  \u{896f}: "\u886C",
  \u{8972}: "\u88AD",
  \u{897e}: "\u897F",
  \u{8988}: "\u6838",
  \u{898b}: "\u89C1",
  \u{898e}: "\u89C3",
  \u{898f}: "\u89C4",
  \u{8993}: "\u89C5",
  \u{8996}: "\u89C6",
  \u{8998}: "\u89C7",
  \u{899c}: "\u773A",
  \u{89a1}: "\u89CB",
  \u{89a6}: "\u89CE",
  \u{89aa}: "\u4EB2",
  \u{89ac}: "\u89CA",
  \u{89af}: "\u89CF",
  \u{89b2}: "\u89D0",
  \u{89b7}: "\u89D1",
  \u{89ba}: "\u89C9",
  \u{89bd}: "\u89C8",
  \u{89bf}: "\u89CC",
  \u{89c0}: "\u89C2",
  \u{89d4}: "\u7B4B",
  \u{89dd}: "\u62B5",
  \u{89f4}: "\u89DE",
  \u{89f6}: "\u89EF",
  \u{89f8}: "\u89E6",
  \u{8a02}: "\u8BA2",
  \u{8a03}: "\u8BA3",
  \u{8a08}: "\u8BA1",
  \u{8a0a}: "\u8BAF",
  \u{8a0c}: "\u8BA7",
  \u{8a0e}: "\u8BA8",
  \u{8a10}: "\u8BA6",
  \u{8a13}: "\u8BAD",
  \u{8a15}: "\u8BAA",
  \u{8a16}: "\u8BAB",
  \u{8a17}: "\u6258",
  \u{8a18}: "\u8BB0",
  \u{8a1b}: "\u8BB9",
  \u{8a1d}: "\u8BB6",
  \u{8a1f}: "\u8BBC",
  \u{8a22}: "\u6B23",
  \u{8a23}: "\u8BC0",
  \u{8a25}: "\u8BB7",
  \u{8a29}: "\u8BBB",
  \u{8a2a}: "\u8BBF",
  \u{8a2d}: "\u8BBE",
  \u{8a31}: "\u8BB8",
  \u{8a34}: "\u8BC9",
  \u{8a36}: "\u8BC3",
  \u{8a3a}: "\u8BCA",
  \u{8a3b}: "\u6CE8",
  \u{8a3c}: "\u8BC1",
  \u{8a41}: "\u8BC2",
  \u{8a46}: "\u8BCB",
  \u{8a4e}: "\u8BB5",
  \u{8a50}: "\u8BC8",
  \u{8a52}: "\u8BD2",
  \u{8a54}: "\u8BCF",
  \u{8a55}: "\u8BC4",
  \u{8a57}: "\u8BC7",
  \u{8a58}: "\u8BCE",
  \u{8a5b}: "\u8BC5",
  \u{8a5e}: "\u8BCD",
  \u{8a60}: "\u548F",
  \u{8a61}: "\u8BE9",
  \u{8a62}: "\u8BE2",
  \u{8a63}: "\u8BE3",
  \u{8a66}: "\u8BD5",
  \u{8a69}: "\u8BD7",
  \u{8a6b}: "\u8BE7",
  \u{8a6c}: "\u8BDF",
  \u{8a6d}: "\u8BE1",
  \u{8a6e}: "\u8BE0",
  \u{8a70}: "\u8BD8",
  \u{8a71}: "\u8BDD",
  \u{8a72}: "\u8BE5",
  \u{8a73}: "\u8BE6",
  \u{8a75}: "\u8BDC",
  \u{8a76}: "\u916C",
  \u{8a7b}: "\u54AF",
  \u{8a7c}: "\u8BD9",
  \u{8a7f}: "\u8BD6",
  \u{8a84}: "\u8BD4",
  \u{8a85}: "\u8BDB",
  \u{8a86}: "\u8BD3",
  \u{8a87}: "\u5938",
  \u{8a8c}: "\u5FD7",
  \u{8a8d}: "\u8BA4",
  \u{8a91}: "\u8BF3",
  \u{8a92}: "\u8BF6",
  \u{8a95}: "\u8BDE",
  \u{8a98}: "\u8BF1",
  \u{8a9a}: "\u8BEE",
  \u{8a9e}: "\u8BED",
  \u{8aa0}: "\u8BDA",
  \u{8aa1}: "\u8BEB",
  \u{8aa3}: "\u8BEC",
  \u{8aa4}: "\u8BEF",
  \u{8aa5}: "\u8BF0",
  \u{8aa6}: "\u8BF5",
  \u{8aa8}: "\u8BF2",
  \u{8aaa}: "\u8BF4",
  \u{8aac}: "\u8BF4",
  \u{8ab0}: "\u8C01",
  \u{8ab2}: "\u8BFE",
  \u{8ab6}: "\u8C07",
  \u{8ab9}: "\u8BFD",
  \u{8abc}: "\u8C0A",
  \u{8abf}: "\u8C03",
  \u{8ac2}: "\u8C04",
  \u{8ac4}: "\u8C06",
  \u{8ac7}: "\u8C08",
  \u{8ac9}: "\u8BFF",
  \u{8acb}: "\u8BF7",
  \u{8acd}: "\u8BE4",
  \u{8acf}: "\u8BF9",
  \u{8ad1}: "\u8BFC",
  \u{8ad2}: "\u8C05",
  \u{8ad6}: "\u8BBA",
  \u{8ad7}: "\u8C02",
  \u{8adb}: "\u8C00",
  \u{8adc}: "\u8C0D",
  \u{8add}: "\u8C1E",
  \u{8ade}: "\u8C1D",
  \u{8ae0}: "\u55A7",
  \u{8ae2}: "\u8BE8",
  \u{8ae4}: "\u8C14",
  \u{8ae6}: "\u8C1B",
  \u{8ae7}: "\u8C10",
  \u{8aeb}: "\u8C0F",
  \u{8aed}: "\u8C15",
  \u{8aee}: "\u8C18",
  \u{8af1}: "\u8BB3",
  \u{8af3}: "\u8C19",
  \u{8af6}: "\u8C0C",
  \u{8af7}: "\u8BBD",
  \u{8af8}: "\u8BF8",
  \u{8afa}: "\u8C1A",
  \u{8afc}: "\u8C16",
  \u{8afe}: "\u8BFA",
  \u{8b00}: "\u8C0B",
  \u{8b01}: "\u8C12",
  \u{8b02}: "\u8C13",
  \u{8b04}: "\u8A8A",
  \u{8b05}: "\u8BCC",
  \u{8b0a}: "\u8C0E",
  \u{8b0e}: "\u8C1C",
  \u{8b10}: "\u8C27",
  \u{8b14}: "\u8C11",
  \u{8b16}: "\u8C21",
  \u{8b17}: "\u8C24",
  \u{8b19}: "\u8C26",
  \u{8b1a}: "\u8C25",
  \u{8b1b}: "\u8BB2",
  \u{8b1d}: "\u8C22",
  \u{8b20}: "\u8C23",
  \u{8b28}: "\u8C1F",
  \u{8b2b}: "\u8C2A",
  \u{8b2c}: "\u8C2C",
  \u{8b33}: "\u8BB4",
  \u{8b39}: "\u8C28",
  \u{8b3c}: "\u547C",
  \u{8b3e}: "\u8C29",
  \u{8b41}: "\u54D7",
  \u{8b46}: "\u563B",
  \u{8b49}: "\u8BC1",
  \u{8b4e}: "\u8C32",
  \u{8b4f}: "\u8BA5",
  \u{8b54}: "\u64B0",
  \u{8b56}: "\u8C2E",
  \u{8b58}: "\u8BC6",
  \u{8b59}: "\u8C2F",
  \u{8b5a}: "\u8C2D",
  \u{8b5c}: "\u8C31",
  \u{8b5f}: "\u566A",
  \u{8b6b}: "\u8C35",
  \u{8b6d}: "\u6BC1",
  \u{8b6f}: "\u8BD1",
  \u{8b70}: "\u8BAE",
  \u{8b74}: "\u8C34",
  \u{8b77}: "\u62A4",
  \u{8b7d}: "\u8A89",
  \u{8b7e}: "\u8C2B",
  \u{8b80}: "\u8BFB",
  \u{8b85}: "\u8C09",
  \u{8b8a}: "\u53D8",
  \u{8b8c}: "\u5BB4",
  \u{8b8e}: "\u96E0",
  \u{8b92}: "\u8C17",
  \u{8b93}: "\u8BA9",
  \u{8b95}: "\u8C30",
  \u{8b96}: "\u8C36",
  \u{8b9a}: "\u8D5E",
  \u{8b9c}: "\u8C20",
  \u{8b9e}: "\u8C33",
  \u{8c3f}: "\u6EAA",
  \u{8c48}: "\u5C82",
  \u{8c4e}: "\u7AD6",
  \u{8c50}: "\u4E30",
  \u{8c54}: "\u8273",
  \u{8c56}: "\u4E8D",
  \u{8c6c}: "\u732A",
  \u{8c76}: "\u8C6E",
  \u{8c8d}: "\u72F8",
  \u{8c93}: "\u732B",
  \u{8c9d}: "\u8D1D",
  \u{8c9e}: "\u8D1E",
  \u{8ca0}: "\u8D1F",
  \u{8ca1}: "\u8D22",
  \u{8ca2}: "\u8D21",
  \u{8ca7}: "\u8D2B",
  \u{8ca8}: "\u8D27",
  \u{8ca9}: "\u8D29",
  \u{8caa}: "\u8D2A",
  \u{8cab}: "\u8D2F",
  \u{8cac}: "\u8D23",
  \u{8caf}: "\u8D2E",
  \u{8cb0}: "\u8D33",
  \u{8cb2}: "\u8D40",
  \u{8cb3}: "\u8D30",
  \u{8cb4}: "\u8D35",
  \u{8cb6}: "\u8D2C",
  \u{8cb7}: "\u4E70",
  \u{8cb8}: "\u8D37",
  \u{8cba}: "\u8D36",
  \u{8cbb}: "\u8D39",
  \u{8cbc}: "\u8D34",
  \u{8cbd}: "\u8D3B",
  \u{8cbf}: "\u8D38",
  \u{8cc0}: "\u8D3A",
  \u{8cc1}: "\u8D32",
  \u{8cc2}: "\u8D42",
  \u{8cc3}: "\u8D41",
  \u{8cc4}: "\u8D3F",
  \u{8cc5}: "\u8D45",
  \u{8cc7}: "\u8D44",
  \u{8cc8}: "\u8D3E",
  \u{8cca}: "\u8D3C",
  \u{8cd1}: "\u8D48",
  \u{8cd2}: "\u8D4A",
  \u{8cd3}: "\u5BBE",
  \u{8cd5}: "\u8D47",
  \u{8cd9}: "\u8D52",
  \u{8cda}: "\u8D49",
  \u{8cdc}: "\u8D50",
  \u{8cde}: "\u8D4F",
  \u{8ce0}: "\u8D54",
  \u{8ce1}: "\u8D53",
  \u{8ce2}: "\u8D24",
  \u{8ce3}: "\u5356",
  \u{8ce4}: "\u8D31",
  \u{8ce6}: "\u8D4B",
  \u{8ce7}: "\u8D55",
  \u{8cea}: "\u8D28",
  \u{8cec}: "\u8D26",
  \u{8ced}: "\u8D4C",
  \u{8cf4}: "\u8D56",
  \u{8cf5}: "\u8D57",
  \u{8cf8}: "\u5269",
  \u{8cfa}: "\u8D5A",
  \u{8cfb}: "\u8D59",
  \u{8cfc}: "\u8D2D",
  \u{8cfd}: "\u8D5B",
  \u{8cfe}: "\u8D5C",
  \u{8d04}: "\u8D3D",
  \u{8d05}: "\u8D58",
  \u{8d08}: "\u8D60",
  \u{8d0a}: "\u8D5E",
  \u{8d0b}: "\u8D5D",
  \u{8d0d}: "\u8D61",
  \u{8d0f}: "\u8D62",
  \u{8d10}: "\u8D46",
  \u{8d13}: "\u8D43",
  \u{8d16}: "\u8D4E",
  \u{8d1b}: "\u8D63",
  \u{8d95}: "\u8D76",
  \u{8d99}: "\u8D75",
  \u{8da8}: "\u8D8B",
  \u{8db2}: "\u8DB1",
  \u{8de1}: "\u8FF9",
  \u{8dfc}: "\u5C40",
  \u{8e10}: "\u8DF5",
  \u{8e21}: "\u8737",
  \u{8e2b}: "\u78B0",
  \u{8e30}: "\u903E",
  \u{8e34}: "\u8E0A",
  \u{8e4c}: "\u8DC4",
  \u{8e55}: "\u8DF8",
  \u{8e5f}: "\u8FF9",
  \u{8e60}: "\u8DD6",
  \u{8e63}: "\u8E52",
  \u{8e64}: "\u8E2A",
  \u{8e67}: "\u7CDF",
  \u{8e7a}: "\u8DF7",
  \u{8e89}: "\u8DB8",
  \u{8e8a}: "\u8E0C",
  \u{8e8b}: "\u8DFB",
  \u{8e8d}: "\u8DC3",
  \u{8e91}: "\u8E2F",
  \u{8e92}: "\u8DDE",
  \u{8e93}: "\u8E2C",
  \u{8e95}: "\u8E70",
  \u{8e9a}: "\u8DF9",
  \u{8ea1}: "\u8E51",
  \u{8ea5}: "\u8E7F",
  \u{8ea6}: "\u8E9C",
  \u{8eaa}: "\u8E8F",
  \u{8ec0}: "\u8EAF",
  \u{8eca}: "\u8F66",
  \u{8ecb}: "\u8F67",
  \u{8ecc}: "\u8F68",
  \u{8ecd}: "\u519B",
  \u{8ed2}: "\u8F69",
  \u{8ed4}: "\u8F6B",
  \u{8edb}: "\u8F6D",
  \u{8edf}: "\u8F6F",
  \u{8ee4}: "\u8F77",
  \u{8eeb}: "\u8F78",
  \u{8ef2}: "\u8F71",
  \u{8ef8}: "\u8F74",
  \u{8ef9}: "\u8F75",
  \u{8efa}: "\u8F7A",
  \u{8efb}: "\u8F72",
  \u{8efc}: "\u8F76",
  \u{8efe}: "\u8F7C",
  \u{8f03}: "\u8F83",
  \u{8f05}: "\u8F82",
  \u{8f07}: "\u8F81",
  \u{8f09}: "\u8F7D",
  \u{8f0a}: "\u8F7E",
  \u{8f12}: "\u8F84",
  \u{8f13}: "\u633D",
  \u{8f14}: "\u8F85",
  \u{8f15}: "\u8F7B",
  \u{8f1b}: "\u8F86",
  \u{8f1c}: "\u8F8E",
  \u{8f1d}: "\u8F89",
  \u{8f1e}: "\u8F8B",
  \u{8f1f}: "\u8F8D",
  \u{8f25}: "\u8F8A",
  \u{8f26}: "\u8F87",
  \u{8f29}: "\u8F88",
  \u{8f2a}: "\u8F6E",
  \u{8f2f}: "\u8F91",
  \u{8f33}: "\u8F8F",
  \u{8f38}: "\u8F93",
  \u{8f3b}: "\u8F90",
  \u{8f3e}: "\u8F97",
  \u{8f3f}: "\u8206",
  \u{8f42}: "\u6BC2",
  \u{8f44}: "\u8F96",
  \u{8f45}: "\u8F95",
  \u{8f46}: "\u8F98",
  \u{8f49}: "\u8F6C",
  \u{8f4d}: "\u8F99",
  \u{8f4e}: "\u8F7F",
  \u{8f54}: "\u8F9A",
  \u{8f5f}: "\u8F70",
  \u{8f61}: "\u8F94",
  \u{8f62}: "\u8F79",
  \u{8f64}: "\u8F73",
  \u{8fa6}: "\u529E",
  \u{8fad}: "\u8F9E",
  \u{8fae}: "\u8FAB",
  \u{8faf}: "\u8FA9",
  \u{8fb2}: "\u519C",
  \u{8fc6}: "\u8FE4",
  \u{8ff4}: "\u56DE",
  \u{8ffa}: "\u4E43",
  \u{9015}: "\u8FF3",
  \u{9019}: "\u8FD9",
  \u{9023}: "\u8FDE",
  \u{9031}: "\u5468",
  \u{9032}: "\u8FDB",
  \u{904a}: "\u6E38",
  \u{904b}: "\u8FD0",
  \u{904e}: "\u8FC7",
  \u{9054}: "\u8FBE",
  \u{9055}: "\u8FDD",
  \u{9059}: "\u9065",
  \u{905c}: "\u900A",
  \u{905e}: "\u9012",
  \u{9060}: "\u8FDC",
  \u{9069}: "\u9002",
  \u{9072}: "\u8FDF",
  \u{9077}: "\u8FC1",
  \u{9078}: "\u9009",
  \u{907a}: "\u9057",
  \u{907c}: "\u8FBD",
  \u{9081}: "\u8FC8",
  \u{9084}: "\u8FD8",
  \u{9087}: "\u8FE9",
  \u{908a}: "\u8FB9",
  \u{908f}: "\u903B",
  \u{9090}: "\u9026",
  \u{90df}: "\u90CF",
  \u{90f5}: "\u90AE",
  \u{9106}: "\u90D3",
  \u{9109}: "\u4E61",
  \u{9112}: "\u90B9",
  \u{9114}: "\u90AC",
  \u{9116}: "\u90E7",
  \u{9127}: "\u9093",
  \u{912d}: "\u90D1",
  \u{9130}: "\u90BB",
  \u{9132}: "\u90F8",
  \u{9134}: "\u90BA",
  \u{9136}: "\u90D0",
  \u{913a}: "\u909D",
  \u{9148}: "\u90E6",
  \u{9156}: "\u9E29",
  \u{9183}: "\u814C",
  \u{9186}: "\u76CF",
  \u{919c}: "\u4E11",
  \u{919e}: "\u915D",
  \u{91ab}: "\u533B",
  \u{91ac}: "\u9171",
  \u{91b1}: "\u53D1",
  \u{91bc}: "\u5BB4",
  \u{91c0}: "\u917F",
  \u{91c1}: "\u8845",
  \u{91c3}: "\u917E",
  \u{91c5}: "\u917D",
  \u{91c6}: "\u91C7",
  \u{91cb}: "\u91CA",
  \u{91d0}: "\u5398",
  \u{91d3}: "\u9486",
  \u{91d4}: "\u9487",
  \u{91d5}: "\u948C",
  \u{91d7}: "\u948A",
  \u{91d8}: "\u9489",
  \u{91d9}: "\u948B",
  \u{91dd}: "\u9488",
  \u{91e3}: "\u9493",
  \u{91e4}: "\u9490",
  \u{91e6}: "\u6263",
  \u{91e7}: "\u948F",
  \u{91e9}: "\u9492",
  \u{91f5}: "\u9497",
  \u{91f7}: "\u948D",
  \u{91f9}: "\u9495",
  \u{91fa}: "\u948E",
  \u{91fe}: "\u497A",
  \u{9200}: "\u94AF",
  \u{9201}: "\u94AB",
  \u{9203}: "\u9498",
  \u{9204}: "\u94AD",
  \u{9208}: "\u949A",
  \u{9209}: "\u94A0",
  \u{920d}: "\u949D",
  \u{9210}: "\u94A4",
  \u{9211}: "\u94A3",
  \u{9214}: "\u949E",
  \u{9215}: "\u94AE",
  \u{921e}: "\u94A7",
  \u{9223}: "\u9499",
  \u{9225}: "\u94AC",
  \u{9226}: "\u949B",
  \u{9227}: "\u94AA",
  \u{922e}: "\u94CC",
  \u{9230}: "\u94C8",
  \u{9233}: "\u94B6",
  \u{9234}: "\u94C3",
  \u{9237}: "\u94B4",
  \u{9238}: "\u94B9",
  \u{9239}: "\u94CD",
  \u{923a}: "\u94B0",
  \u{923d}: "\u94B8",
  \u{923e}: "\u94C0",
  \u{923f}: "\u94BF",
  \u{9240}: "\u94BE",
  \u{9245}: "\u949C",
  \u{9246}: "\u94BB",
  \u{9248}: "\u94CA",
  \u{9249}: "\u94C9",
  \u{924b}: "\u5228",
  \u{924d}: "\u94CB",
  \u{9251}: "\u94C2",
  \u{9255}: "\u94B7",
  \u{9257}: "\u94B3",
  \u{925a}: "\u94C6",
  \u{925b}: "\u94C5",
  \u{925e}: "\u94BA",
  \u{9262}: "\u94B5",
  \u{9264}: "\u94A9",
  \u{9266}: "\u94B2",
  \u{926c}: "\u94BC",
  \u{926d}: "\u94BD",
  \u{9276}: "\u94CF",
  \u{9278}: "\u94F0",
  \u{927a}: "\u94D2",
  \u{927b}: "\u94EC",
  \u{927f}: "\u94EA",
  \u{9280}: "\u94F6",
  \u{9283}: "\u94F3",
  \u{9285}: "\u94DC",
  \u{9291}: "\u94E3",
  \u{9293}: "\u94E8",
  \u{9296}: "\u94E2",
  \u{9298}: "\u94ED",
  \u{929a}: "\u94EB",
  \u{929c}: "\u8854",
  \u{92a0}: "\u94D1",
  \u{92a3}: "\u94F7",
  \u{92a5}: "\u94F1",
  \u{92a6}: "\u94DF",
  \u{92a8}: "\u94F5",
  \u{92a9}: "\u94E5",
  \u{92aa}: "\u94D5",
  \u{92ab}: "\u94EF",
  \u{92ac}: "\u94D0",
  \u{92b1}: "\u94DE",
  \u{92b2}: "\u710A",
  \u{92b3}: "\u9510",
  \u{92b7}: "\u9500",
  \u{92b9}: "\u9508",
  \u{92bb}: "\u9511",
  \u{92bc}: "\u9509",
  \u{92c1}: "\u94DD",
  \u{92c3}: "\u9512",
  \u{92c5}: "\u950C",
  \u{92c7}: "\u94A1",
  \u{92cc}: "\u94E4",
  \u{92cf}: "\u94D7",
  \u{92d2}: "\u950B",
  \u{92dd}: "\u950A",
  \u{92df}: "\u9513",
  \u{92e3}: "\u94D8",
  \u{92e4}: "\u9504",
  \u{92e5}: "\u9503",
  \u{92e6}: "\u9514",
  \u{92e8}: "\u9507",
  \u{92e9}: "\u94D3",
  \u{92ea}: "\u94FA",
  \u{92ee}: "\u94D6",
  \u{92ef}: "\u9506",
  \u{92f0}: "\u9502",
  \u{92f1}: "\u94FD",
  \u{92f6}: "\u950D",
  \u{92f8}: "\u952F",
  \u{92fb}: "\u9274",
  \u{92fc}: "\u94A2",
  \u{9301}: "\u951E",
  \u{9304}: "\u5F55",
  \u{9306}: "\u9516",
  \u{9307}: "\u952B",
  \u{9308}: "\u9529",
  \u{9310}: "\u9525",
  \u{9312}: "\u9515",
  \u{9315}: "\u951F",
  \u{9318}: "\u9524",
  \u{9319}: "\u9531",
  \u{931a}: "\u94EE",
  \u{931b}: "\u951B",
  \u{931f}: "\u952C",
  \u{9320}: "\u952D",
  \u{9322}: "\u94B1",
  \u{9326}: "\u9526",
  \u{9328}: "\u951A",
  \u{932b}: "\u9521",
  \u{932e}: "\u9522",
  \u{932f}: "\u9519",
  \u{9333}: "\u9530",
  \u{9336}: "\u8868",
  \u{9338}: "\u94FC",
  \u{9340}: "\u951D",
  \u{9341}: "\u9528",
  \u{9343}: "\u952A",
  \u{9346}: "\u9494",
  \u{9347}: "\u9534",
  \u{934a}: "\u70BC",
  \u{934b}: "\u9505",
  \u{934d}: "\u9540",
  \u{9354}: "\u9537",
  \u{9358}: "\u94E1",
  \u{935a}: "\u9496",
  \u{935b}: "\u953B",
  \u{9364}: "\u9538",
  \u{9365}: "\u9532",
  \u{9369}: "\u9518",
  \u{936c}: "\u9539",
  \u{9370}: "\u953E",
  \u{9375}: "\u952E",
  \u{9376}: "\u9536",
  \u{937a}: "\u9517",
  \u{937c}: "\u9488",
  \u{937e}: "\u949F",
  \u{9382}: "\u9541",
  \u{9384}: "\u953F",
  \u{9387}: "\u9545",
  \u{938a}: "\u9551",
  \u{938c}: "\u9570",
  \u{9394}: "\u9555",
  \u{9396}: "\u9501",
  \u{9397}: "\u67AA",
  \u{9398}: "\u9549",
  \u{939a}: "\u9524",
  \u{93a1}: "\u9543",
  \u{93a2}: "\u94A8",
  \u{93a3}: "\u84E5",
  \u{93a6}: "\u954F",
  \u{93a7}: "\u94E0",
  \u{93a9}: "\u94E9",
  \u{93aa}: "\u953C",
  \u{93ac}: "\u9550",
  \u{93ae}: "\u9547",
  \u{93b0}: "\u9552",
  \u{93b3}: "\u954D",
  \u{93b5}: "\u9553",
  \u{93bf}: "\u954E",
  \u{93c3}: "\u955E",
  \u{93c7}: "\u955F",
  \u{93c8}: "\u94FE",
  \u{93cc}: "\u9546",
  \u{93cd}: "\u9559",
  \u{93d1}: "\u955D",
  \u{93d7}: "\u94FF",
  \u{93d8}: "\u9535",
  \u{93dc}: "\u9557",
  \u{93dd}: "\u9558",
  \u{93de}: "\u955B",
  \u{93df}: "\u94F2",
  \u{93e1}: "\u955C",
  \u{93e2}: "\u9556",
  \u{93e4}: "\u9542",
  \u{93e8}: "\u933E",
  \u{93f0}: "\u955A",
  \u{93f5}: "\u94E7",
  \u{93f7}: "\u9564",
  \u{93f9}: "\u956A",
  \u{93fa}: "\u497D",
  \u{93fd}: "\u9508",
  \u{9403}: "\u94D9",
  \u{9409}: "\u94E3",
  \u{940b}: "\u94F4",
  \u{9410}: "\u9563",
  \u{9412}: "\u94F9",
  \u{9413}: "\u9566",
  \u{9414}: "\u9561",
  \u{9418}: "\u949F",
  \u{9419}: "\u956B",
  \u{941d}: "\u9562",
  \u{9420}: "\u9568",
  \u{9425}: "\u4985",
  \u{9426}: "\u950E",
  \u{9427}: "\u950F",
  \u{9428}: "\u9544",
  \u{942b}: "\u954C",
  \u{942e}: "\u9570",
  \u{942f}: "\u4983",
  \u{9432}: "\u956F",
  \u{9433}: "\u956D",
  \u{9435}: "\u94C1",
  \u{9436}: "\u956E",
  \u{9438}: "\u94CE",
  \u{943a}: "\u94DB",
  \u{943f}: "\u9571",
  \u{9444}: "\u94F8",
  \u{944a}: "\u956C",
  \u{944c}: "\u9554",
  \u{9451}: "\u9274",
  \u{9452}: "\u9274",
  \u{9454}: "\u9572",
  \u{9455}: "\u9527",
  \u{945e}: "\u9574",
  \u{9460}: "\u94C4",
  \u{9463}: "\u9573",
  \u{9464}: "\u5228",
  \u{9465}: "\u9565",
  \u{946a}: "\u7089",
  \u{946d}: "\u9567",
  \u{9470}: "\u94A5",
  \u{9472}: "\u9576",
  \u{9475}: "\u7F50",
  \u{9477}: "\u954A",
  \u{9479}: "\u9569",
  \u{947c}: "\u9523",
  \u{947d}: "\u94BB",
  \u{947e}: "\u92AE",
  \u{947f}: "\u51FF",
  \u{9481}: "\u4986",
  \u{9482}: "\u954B",
  \u{9577}: "\u957F",
  \u{9580}: "\u95E8",
  \u{9582}: "\u95E9",
  \u{9583}: "\u95EA",
  \u{9586}: "\u95EB",
  \u{9589}: "\u95ED",
  \u{958b}: "\u5F00",
  \u{958c}: "\u95F6",
  \u{958e}: "\u95F3",
  \u{958f}: "\u95F0",
  \u{9591}: "\u95F2",
  \u{9592}: "\u95F2",
  \u{9593}: "\u95F4",
  \u{9594}: "\u95F5",
  \u{9598}: "\u95F8",
  \u{95a1}: "\u9602",
  \u{95a3}: "\u9601",
  \u{95a4}: "\u5408",
  \u{95a5}: "\u9600",
  \u{95a8}: "\u95FA",
  \u{95a9}: "\u95FD",
  \u{95ab}: "\u9603",
  \u{95ac}: "\u9606",
  \u{95ad}: "\u95FE",
  \u{95b1}: "\u9605",
  \u{95b6}: "\u960A",
  \u{95b9}: "\u9609",
  \u{95bb}: "\u960E",
  \u{95bc}: "\u960F",
  \u{95bd}: "\u960D",
  \u{95be}: "\u9608",
  \u{95bf}: "\u960C",
  \u{95c3}: "\u9612",
  \u{95c6}: "\u677F",
  \u{95c7}: "\u6697",
  \u{95c8}: "\u95F1",
  \u{95ca}: "\u9614",
  \u{95cb}: "\u9615",
  \u{95cc}: "\u9611",
  \u{95d0}: "\u9617",
  \u{95d3}: "\u95FF",
  \u{95d4}: "\u9616",
  \u{95d5}: "\u9619",
  \u{95d6}: "\u95EF",
  \u{95dc}: "\u5173",
  \u{95de}: "\u961A",
  \u{95e1}: "\u9610",
  \u{95e2}: "\u8F9F",
  \u{95e5}: "\u95FC",
  \u{9628}: "\u5384",
  \u{962c}: "\u5751",
  \u{962f}: "\u5740",
  \u{964f}: "\u968B",
  \u{9658}: "\u9649",
  \u{965d}: "\u9655",
  \u{965e}: "\u5347",
  \u{9663}: "\u9635",
  \u{9670}: "\u9634",
  \u{9673}: "\u9648",
  \u{9678}: "\u9646",
  \u{967d}: "\u9633",
  \u{9684}: "\u5824",
  \u{9689}: "\u9667",
  \u{968a}: "\u961F",
  \u{968e}: "\u9636",
  \u{9695}: "\u9668",
  \u{969b}: "\u9645",
  \u{96a4}: "\u9893",
  \u{96a8}: "\u968F",
  \u{96aa}: "\u9669",
  \u{96b1}: "\u9690",
  \u{96b4}: "\u9647",
  \u{96b8}: "\u96B6",
  \u{96bb}: "\u53EA",
  \u{96cb}: "\u96BD",
  \u{96d6}: "\u867D",
  \u{96d9}: "\u53CC",
  \u{96db}: "\u96CF",
  \u{96dc}: "\u6742",
  \u{96de}: "\u9E21",
  \u{96e2}: "\u79BB",
  \u{96e3}: "\u96BE",
  \u{96f2}: "\u4E91",
  \u{96fb}: "\u7535",
  \u{9724}: "\u6E9C",
  \u{9727}: "\u96FE",
  \u{973d}: "\u9701",
  \u{9742}: "\u96F3",
  \u{9744}: "\u972D",
  \u{9746}: "\u53C7",
  \u{9748}: "\u7075",
  \u{9749}: "\u53C6",
  \u{975a}: "\u9753",
  \u{975c}: "\u9759",
  \u{9766}: "\u817C",
  \u{9768}: "\u9765",
  \u{978f}: "\u5DE9",
  \u{97a6}: "\u79CB",
  \u{97c1}: "\u7F30",
  \u{97c3}: "\u9791",
  \u{97c6}: "\u5343",
  \u{97c9}: "\u97AF",
  \u{97cb}: "\u97E6",
  \u{97cc}: "\u97E7",
  \u{97cd}: "\u97E8",
  \u{97d3}: "\u97E9",
  \u{97d9}: "\u97EA",
  \u{97dc}: "\u97EC",
  \u{97de}: "\u97EB",
  \u{97fb}: "\u97F5",
  \u{97ff}: "\u54CD",
  \u{9801}: "\u9875",
  \u{9802}: "\u9876",
  \u{9803}: "\u9877",
  \u{9805}: "\u9879",
  \u{9806}: "\u987A",
  \u{9807}: "\u9878",
  \u{9808}: "\u987B",
  \u{980a}: "\u987C",
  \u{980c}: "\u9882",
  \u{980e}: "\u9880",
  \u{980f}: "\u9883",
  \u{9810}: "\u9884",
  \u{9811}: "\u987D",
  \u{9812}: "\u9881",
  \u{9813}: "\u987F",
  \u{9817}: "\u9887",
  \u{9818}: "\u9886",
  \u{981c}: "\u988C",
  \u{9821}: "\u9889",
  \u{9824}: "\u9890",
  \u{9826}: "\u988F",
  \u{982b}: "\u4FEF",
  \u{982d}: "\u5934",
  \u{9830}: "\u988A",
  \u{9832}: "\u988B",
  \u{9837}: "\u9894",
  \u{9838}: "\u9888",
  \u{9839}: "\u9893",
  \u{983b}: "\u9891",
  \u{9846}: "\u9897",
  \u{984c}: "\u9898",
  \u{984d}: "\u989D",
  \u{984e}: "\u816D",
  \u{984f}: "\u989C",
  \u{9852}: "\u9899",
  \u{9853}: "\u989B",
  \u{9854}: "\u989C",
  \u{9858}: "\u613F",
  \u{9859}: "\u98A1",
  \u{985b}: "\u98A0",
  \u{985e}: "\u7C7B",
  \u{9862}: "\u989F",
  \u{9865}: "\u98A2",
  \u{9867}: "\u987E",
  \u{986b}: "\u98A4",
  \u{986c}: "\u98A5",
  \u{986f}: "\u663E",
  \u{9870}: "\u98A6",
  \u{9871}: "\u9885",
  \u{9873}: "\u989E",
  \u{9874}: "\u98A7",
  \u{98a8}: "\u98CE",
  \u{98ae}: "\u98D1",
  \u{98af}: "\u98D2",
  \u{98b1}: "\u53F0",
  \u{98b3}: "\u522E",
  \u{98b6}: "\u98D3",
  \u{98b8}: "\u98D4",
  \u{98ba}: "\u626C",
  \u{98bc}: "\u98D5",
  \u{98c0}: "\u98D7",
  \u{98c4}: "\u98D8",
  \u{98c6}: "\u98D9",
  \u{98c8}: "\u98DA",
  \u{98db}: "\u98DE",
  \u{98e2}: "\u9965",
  \u{98e5}: "\u9966",
  \u{98e9}: "\u9968",
  \u{98ea}: "\u996A",
  \u{98eb}: "\u996B",
  \u{98ed}: "\u996C",
  \u{98ef}: "\u996D",
  \u{98f2}: "\u996E",
  \u{98f4}: "\u9974",
  \u{98fc}: "\u9972",
  \u{98fd}: "\u9971",
  \u{98fe}: "\u9970",
  \u{98ff}: "\u9973",
  \u{9903}: "\u997A",
  \u{9904}: "\u9978",
  \u{9905}: "\u997C",
  \u{9908}: "\u7CCD",
  \u{9909}: "\u9977",
  \u{990a}: "\u517B",
  \u{990c}: "\u9975",
  \u{990e}: "\u9979",
  \u{990f}: "\u997B",
  \u{9911}: "\u997D",
  \u{9912}: "\u9981",
  \u{9913}: "\u997F",
  \u{9914}: "\u54FA",
  \u{9918}: "\u4F59",
  \u{991a}: "\u80B4",
  \u{991b}: "\u9984",
  \u{991c}: "\u9983",
  \u{991e}: "\u996F",
  \u{9921}: "\u9985",
  \u{9928}: "\u9986",
  \u{992c}: "\u7CCA",
  \u{9931}: "\u7CC7",
  \u{9933}: "\u9967",
  \u{9935}: "\u5582",
  \u{9936}: "\u9989",
  \u{9937}: "\u9987",
  \u{993a}: "\u998E",
  \u{993c}: "\u9969",
  \u{993d}: "\u9988",
  \u{993e}: "\u998F",
  \u{993f}: "\u998A",
  \u{9943}: "\u998D",
  \u{9945}: "\u9992",
  \u{9948}: "\u9990",
  \u{9949}: "\u9991",
  \u{994a}: "\u9993",
  \u{994b}: "\u9988",
  \u{994c}: "\u9994",
  \u{9951}: "\u9965",
  \u{9952}: "\u9976",
  \u{9957}: "\u98E8",
  \u{995c}: "\u990D",
  \u{995e}: "\u998B",
  \u{995f}: "\u9995",
  \u{99ac}: "\u9A6C",
  \u{99ad}: "\u9A6D",
  \u{99ae}: "\u51AF",
  \u{99b1}: "\u9A6E",
  \u{99b3}: "\u9A70",
  \u{99b4}: "\u9A6F",
  \u{99c1}: "\u9A73",
  \u{99d0}: "\u9A7B",
  \u{99d1}: "\u9A7D",
  \u{99d2}: "\u9A79",
  \u{99d4}: "\u9A75",
  \u{99d5}: "\u9A7E",
  \u{99d8}: "\u9A80",
  \u{99d9}: "\u9A78",
  \u{99db}: "\u9A76",
  \u{99dd}: "\u9A7C",
  \u{99df}: "\u9A77",
  \u{99e2}: "\u9A88",
  \u{99ed}: "\u9A87",
  \u{99ee}: "\u9A73",
  \u{99f1}: "\u9A86",
  \u{99f8}: "\u9A8E",
  \u{99ff}: "\u9A8F",
  \u{9a01}: "\u9A8B",
  \u{9a03}: "\u5446",
  \u{9a05}: "\u9A93",
  \u{9a0d}: "\u9A92",
  \u{9a0e}: "\u9A91",
  \u{9a0f}: "\u9A90",
  \u{9a16}: "\u9A9B",
  \u{9a19}: "\u9A97",
  \u{9a23}: "\u9B03",
  \u{9a2b}: "\u9A9E",
  \u{9a2d}: "\u9A98",
  \u{9a2e}: "\u9A9D",
  \u{9a30}: "\u817E",
  \u{9a36}: "\u9A7A",
  \u{9a37}: "\u9A9A",
  \u{9a38}: "\u9A9F",
  \u{9a3e}: "\u9AA1",
  \u{9a40}: "\u84E6",
  \u{9a41}: "\u9A9C",
  \u{9a42}: "\u9A96",
  \u{9a43}: "\u9AA0",
  \u{9a44}: "\u9AA2",
  \u{9a45}: "\u9A71",
  \u{9a4a}: "\u9A85",
  \u{9a4d}: "\u9A81",
  \u{9a4f}: "\u9AA3",
  \u{9a55}: "\u9A84",
  \u{9a57}: "\u9A8C",
  \u{9a5a}: "\u60CA",
  \u{9a5b}: "\u9A7F",
  \u{9a5f}: "\u9AA4",
  \u{9a62}: "\u9A74",
  \u{9a64}: "\u9AA7",
  \u{9a65}: "\u9AA5",
  \u{9a6a}: "\u9A8A",
  \u{9aaf}: "\u80AE",
  \u{9acf}: "\u9AC5",
  \u{9ad2}: "\u810F",
  \u{9ad4}: "\u4F53",
  \u{9ad5}: "\u9ACC",
  \u{9ad6}: "\u9ACB",
  \u{9ae3}: "\u4EFF",
  \u{9aee}: "\u53D1",
  \u{9b06}: "\u677E",
  \u{9b0d}: "\u80E1",
  \u{9b1a}: "\u987B",
  \u{9b22}: "\u9B13",
  \u{9b25}: "\u6597",
  \u{9b27}: "\u95F9",
  \u{9b28}: "\u54C4",
  \u{9b29}: "\u960B",
  \u{9b2e}: "\u9604",
  \u{9b31}: "\u90C1",
  \u{9b4e}: "\u9B49",
  \u{9b58}: "\u9B47",
  \u{9b5a}: "\u9C7C",
  \u{9b5b}: "\u9C7D",
  \u{9b68}: "\u8C5A",
  \u{9b6f}: "\u9C81",
  \u{9b74}: "\u9C82",
  \u{9b77}: "\u9C7F",
  \u{9b81}: "\u9C85",
  \u{9b83}: "\u9C86",
  \u{9b8d}: "\u9C8F",
  \u{9b90}: "\u9C90",
  \u{9b91}: "\u9C8D",
  \u{9b92}: "\u9C8B",
  \u{9b93}: "\u9C8A",
  \u{9b9a}: "\u9C92",
  \u{9b9e}: "\u9C95",
  \u{9ba3}: "\u4C9F",
  \u{9ba6}: "\u9C96",
  \u{9baa}: "\u9C94",
  \u{9bab}: "\u9C9B",
  \u{9bad}: "\u9C91",
  \u{9bae}: "\u9C9C",
  \u{9bba}: "\u9C9D",
  \u{9bc0}: "\u9CA7",
  \u{9bc1}: "\u9CA0",
  \u{9bc7}: "\u9CA9",
  \u{9bc9}: "\u9CA4",
  \u{9bca}: "\u9CA8",
  \u{9bd4}: "\u9CBB",
  \u{9bd6}: "\u9CAD",
  \u{9bd7}: "\u9C9E",
  \u{9bdb}: "\u9CB7",
  \u{9bdd}: "\u9CB4",
  \u{9be1}: "\u9CB1",
  \u{9be2}: "\u9CB5",
  \u{9be4}: "\u9CB2",
  \u{9be7}: "\u9CB3",
  \u{9be8}: "\u9CB8",
  \u{9bea}: "\u9CAE",
  \u{9beb}: "\u9CB0",
  \u{9bf0}: "\u9C87",
  \u{9bf4}: "\u9CBA",
  \u{9bfd}: "\u9CAB",
  \u{9bff}: "\u9CCA",
  \u{9c02}: "\u9C97",
  \u{9c08}: "\u9CBD",
  \u{9c09}: "\u9CC7",
  \u{9c0c}: "\u4CA1",
  \u{9c0d}: "\u9CC5",
  \u{9c12}: "\u9CC6",
  \u{9c13}: "\u9CC3",
  \u{9c1b}: "\u9CC1",
  \u{9c1c}: "\u9CD2",
  \u{9c1f}: "\u9CD1",
  \u{9c20}: "\u9CCB",
  \u{9c23}: "\u9CA5",
  \u{9c25}: "\u9CCF",
  \u{9c27}: "\u4CA2",
  \u{9c28}: "\u9CCE",
  \u{9c29}: "\u9CD0",
  \u{9c2d}: "\u9CCD",
  \u{9c31}: "\u9CA2",
  \u{9c32}: "\u9CCC",
  \u{9c33}: "\u9CD3",
  \u{9c35}: "\u9CD8",
  \u{9c37}: "\u9CA6",
  \u{9c39}: "\u9CA3",
  \u{9c3b}: "\u9CD7",
  \u{9c3c}: "\u9CDB",
  \u{9c3e}: "\u9CD4",
  \u{9c45}: "\u9CD9",
  \u{9c48}: "\u9CD5",
  \u{9c49}: "\u9CD6",
  \u{9c52}: "\u9CDF",
  \u{9c54}: "\u9CDD",
  \u{9c56}: "\u9CDC",
  \u{9c57}: "\u9CDE",
  \u{9c58}: "\u9C9F",
  \u{9c5d}: "\u9CBC",
  \u{9c5f}: "\u9C8E",
  \u{9c60}: "\u9C99",
  \u{9c63}: "\u9CE3",
  \u{9c67}: "\u9CE2",
  \u{9c68}: "\u9CBF",
  \u{9c6d}: "\u9C9A",
  \u{9c77}: "\u9CC4",
  \u{9c78}: "\u9C88",
  \u{9c7a}: "\u9CA1",
  \u{9ce5}: "\u9E1F",
  \u{9ce7}: "\u51EB",
  \u{9ce9}: "\u9E20",
  \u{9cf3}: "\u51E4",
  \u{9cf4}: "\u9E23",
  \u{9cf6}: "\u9E22",
  \u{9cfe}: "\u4D13",
  \u{9d06}: "\u9E29",
  \u{9d07}: "\u9E28",
  \u{9d08}: "\u96C1",
  \u{9d09}: "\u9E26",
  \u{9d12}: "\u9E30",
  \u{9d15}: "\u9E35",
  \u{9d1b}: "\u9E33",
  \u{9d1d}: "\u9E32",
  \u{9d1e}: "\u9E2E",
  \u{9d1f}: "\u9E31",
  \u{9d23}: "\u9E2A",
  \u{9d26}: "\u9E2F",
  \u{9d28}: "\u9E2D",
  \u{9d2f}: "\u9E38",
  \u{9d30}: "\u9E39",
  \u{9d34}: "\u9E3B",
  \u{9d37}: "\u4D15",
  \u{9d3b}: "\u9E3F",
  \u{9d3f}: "\u9E3D",
  \u{9d41}: "\u4D14",
  \u{9d42}: "\u9E3A",
  \u{9d43}: "\u9E3C",
  \u{9d51}: "\u9E43",
  \u{9d52}: "\u9E46",
  \u{9d53}: "\u9E41",
  \u{9d5c}: "\u9E48",
  \u{9d5d}: "\u9E45",
  \u{9d60}: "\u9E44",
  \u{9d61}: "\u9E49",
  \u{9d6a}: "\u9E4C",
  \u{9d6c}: "\u9E4F",
  \u{9d6e}: "\u9E50",
  \u{9d6f}: "\u9E4E",
  \u{9d70}: "\u96D5",
  \u{9d72}: "\u9E4A",
  \u{9d84}: "\u4D16",
  \u{9d87}: "\u9E2B",
  \u{9d89}: "\u9E51",
  \u{9d8a}: "\u9E52",
  \u{9d8f}: "\u9E21",
  \u{9d93}: "\u9E4B",
  \u{9d96}: "\u9E59",
  \u{9d98}: "\u9E55",
  \u{9d9a}: "\u9E57",
  \u{9da1}: "\u9E56",
  \u{9da5}: "\u9E5B",
  \u{9da9}: "\u9E5C",
  \u{9daa}: "\u4D17",
  \u{9dac}: "\u9E27",
  \u{9daf}: "\u83BA",
  \u{9db1}: "\u9A9E",
  \u{9db4}: "\u9E64",
  \u{9dba}: "\u9E61",
  \u{9dbb}: "\u9E58",
  \u{9dbc}: "\u9E63",
  \u{9dbf}: "\u9E5A",
  \u{9dc2}: "\u9E5E",
  \u{9dc9}: "\u4D18",
  \u{9dd3}: "\u9E67",
  \u{9dd6}: "\u9E65",
  \u{9dd7}: "\u9E25",
  \u{9dd9}: "\u9E37",
  \u{9dda}: "\u9E68",
  \u{9de5}: "\u9E36",
  \u{9de6}: "\u9E6A",
  \u{9def}: "\u9E69",
  \u{9df0}: "\u71D5",
  \u{9df2}: "\u9E6B",
  \u{9df3}: "\u9E47",
  \u{9df4}: "\u9E47",
  \u{9df8}: "\u9E6C",
  \u{9df9}: "\u9E70",
  \u{9dfa}: "\u9E6D",
  \u{9e07}: "\u9E6F",
  \u{9e0a}: "\u4D19",
  \u{9e0c}: "\u9E71",
  \u{9e15}: "\u9E2C",
  \u{9e1a}: "\u9E66",
  \u{9e1b}: "\u9E73",
  \u{9e1d}: "\u9E42",
  \u{9e1e}: "\u9E3E",
  \u{9e75}: "\u5364",
  \u{9e79}: "\u54B8",
  \u{9e7a}: "\u9E7E",
  \u{9e7c}: "\u7877",
  \u{9e7d}: "\u76D0",
  \u{9e97}: "\u4E3D",
  \u{9ea5}: "\u9EA6",
  \u{9ea9}: "\u9EB8",
  \u{9eb5}: "\u9762",
  \u{9ebc}: "\u4E48",
  \u{9ec3}: "\u9EC4",
  \u{9ecc}: "\u9EC9",
  \u{9ede}: "\u70B9",
  \u{9ee8}: "\u515A",
  \u{9ef2}: "\u9EEA",
  \u{9ef4}: "\u9709",
  \u{9ef6}: "\u9EE1",
  \u{9ef7}: "\u9EE9",
  \u{9efd}: "\u9EFE",
  \u{9eff}: "\u9F0B",
  \u{9f07}: "\u9CCC",
  \u{9f09}: "\u9F0D",
  \u{9f15}: "\u51AC",
  \u{9f34}: "\u9F39",
  \u{9f4a}: "\u9F50",
  \u{9f4b}: "\u658B",
  \u{9f4e}: "\u8D4D",
  \u{9f4f}: "\u9F51",
  \u{9f52}: "\u9F7F",
  \u{9f54}: "\u9F80",
  \u{9f59}: "\u9F85",
  \u{9f5c}: "\u9F87",
  \u{9f5f}: "\u9F83",
  \u{9f60}: "\u9F86",
  \u{9f61}: "\u9F84",
  \u{9f63}: "\u51FA",
  \u{9f66}: "\u9F88",
  \u{9f67}: "\u556E",
  \u{9f6a}: "\u9F8A",
  \u{9f6c}: "\u9F89",
  \u{9f72}: "\u9F8B",
  \u{9f76}: "\u816D",
  \u{9f77}: "\u9F8C",
  \u{9f8d}: "\u9F99",
  \u{9f90}: "\u5E9E",
  \u{9f91}: "\u4DAE",
  \u{9f94}: "\u9F9A",
  \u{9f95}: "\u9F9B",
  \u{9f9c}: "\u9F9F",
  \u{fa0c}: "\u5140"
};
// ../web/src/edition/ReadingFormatsData.json
var ReadingFormatsData_default = {
  specs: [{ id: "mc_display", title: "\u5EE3\u97FB\u62FC\u97F3\u3001\u64EC\u97F3\u53CA\u97F3\u97FB\u5730\u4F4D\u63CF\u8FF0\u683C\u5F0F", multiple: !0, options: [{ id: "0", title: "\u5207\u97FB\u62FC\u97F3" }, { id: "1", title: "\u767D\u4E00\u5E73\u8F49\u5BEB" }, { id: "2", title: "\u53E4\u97FB\u7F85\u99AC\u5B57" }, { id: "3", title: "\u6709\u5973\u7F85\u99AC\u5B57" }, { id: "100", title: "\u9AD9\u672C\u6F22\u64EC\u97F3" }, { id: "101", title: "\u738B\u529B\uFF081957\uFF09\u64EC\u97F3" }, { id: "102", title: "\u738B\u529B\uFF081985\uFF09\u64EC\u97F3" }, { id: "103", title: "\u674E\u69AE\u64EC\u97F3" }, { id: "104", title: "\u90B5\u69AE\u82AC\u64EC\u97F3" }, { id: "105", title: "\u84B2\u7ACB\u672C\u64EC\u97F3" }, { id: "106", title: "\u912D\u5F35\u5C19\u82B3\u64EC\u97F3" }, { id: "107", title: "\u6F58\u609F\u96F2\uFF082000\uFF09\u64EC\u97F3" }, { id: "108", title: "\u6F58\u609F\u96F2\uFF082013\uFF09\u64EC\u97F3" }, { id: "109", title: "\u6F58\u609F\u96F2\uFF082023\uFF09\u64EC\u97F3" }, { id: "110", title: "unt\uFF082026\uFF09\u64EC\u97F3\uFF0CRTR\u65B9\u6848" }, { id: "111", title: "unt\uFF082026\uFF09\u64EC\u97F3\uFF0CATR\u65B9\u6848" }, { id: "112", title: "unt\u901A\u4FD7\u64EC\u97F3" }, { id: "113", title: "msoeg\u64EC\u97F3" }, { id: "200", title: "\u5207\u97FB\u97F3\u7CFB\u63CF\u8FF0" }, { id: "201", title: "\u651D" }, { id: "202", title: "\u65B9\u97F3\u5B57\u5F59\u63CF\u8FF0" }, { id: "300", title: "\u5EE3\u97FB\u97FB\u76EE\u539F\u8C8C" }, { id: "301", title: "\u6298\u5408\u5E73\u6C34\u97FB\u76EE\u539F\u8C8C" }, { id: "400", title: "\u53CD\u5207" }], defaults: ["0", "109", "110", "200", "201", "300", "400"] }, { id: "zt_display", title: "\u4E2D\u5510\uFF08\u97FB\u5716\uFF09\u64EC\u97F3", multiple: !0, options: [{ id: "0", title: "unt" }, { id: "1", title: "\u8F9B\u514B" }], defaults: ["0"] }, { id: "zyyy_display", title: "\u4E2D\u539F\u97F3\u97FB\u64EC\u97F3", multiple: !0, options: [{ id: "0", title: "\u694A\u8010\u601D" }, { id: "1", title: "\u5BE7\u7E7C\u798F" }, { id: "2", title: "\u859B\u9CF3\u751F\uFF08\u97F3\u4F4D\u5F62\u5F0F\uFF09" }, { id: "3", title: "unt\uFF08\u97F3\u4F4D\u5F62\u5F0F\uFF09" }, { id: "4", title: "unt" }], defaults: ["4"] }, { id: "mandarin_display", title: "\u666E\u901A\u8A71", multiple: !1, options: [{ id: "0", title: "\u97F3\u6A19" }, { id: "1", title: "\u6F22\u8A9E\u62FC\u97F3" }, { id: "2", title: "\u6CE8\u97F3\u7B26\u865F" }], defaults: ["0"] }, { id: "cantonese_romanization", title: "\u9999\u6E2F\u7CB5\u8A9E\u62FC\u97F3\uFF08\u7528\u65BC\u8F38\u5165\u548C\u986F\u793A\uFF09", multiple: !1, options: [{ id: "0", title: "\u97F3\u6A19" }, { id: "1", title: "\u9999\u6E2F\u8A9E\u8A00\u5B78\u5B78\u6703\u5F0F\uFF08\u7CB5\u62FC\uFF09" }, { id: "2", title: "\u6559\u9662\u5F0F" }, { id: "3", title: "\u8036\u9B6F\u5F0F" }, { id: "4", title: "\u5289\u932B\u7965\u5F0F" }], defaults: ["0"] }, { id: "minnan_display", title: "\u9AD8\u96C4\u95A9\u5357\u8A9E", multiple: !1, options: [{ id: "0", title: "\u97F3\u6A19" }, { id: "1", title: "\u81FA\u7F85\u62FC\u97F3" }], defaults: ["0"] }, { id: "dgy_display", title: "\u6771\u5E72\u7518\u8085\u8A71", multiple: !0, options: [{ id: "0", title: "\u97F3\u6A19" }, { id: "1", title: "\u897F\u91CC\u723E\u5B57\u6BCD" }], defaults: ["0", "1"] }, { id: "vietnamese_tone_position", title: "\u8D8A\u5357\u8A9E", multiple: !1, options: [{ id: "0", title: "\u97F3\u6A19" }, { id: "1", title: "\u820A\u5F0F\uFF08h\xF2a, th\u1EE7y\uFF09" }, { id: "2", title: "\u65B0\u5F0F\uFF08ho\xE0, thu\u1EF7\uFF09" }], defaults: ["0"] }, { id: "korean_display", title: "\u671D\u9BAE\u8A9E", multiple: !1, options: [{ id: "0", title: "\u97F3\u6A19" }, { id: "1", title: "\u8AFA\u6587" }, { id: "2", title: "\u6587\u89C0\u90E82000\u5E74\u5F0F\u7F85\u99AC\u5B57" }], defaults: ["0"] }, { id: "japanese_display", title: "\u65E5\u8A9E", multiple: !1, options: [{ id: "0", title: "\u97F3\u6A19" }, { id: "1", title: "\u5E73\u5047\u540D" }, { id: "2", title: "\u7247\u5047\u540D" }, { id: "3", title: "\u65E5\u672C\u5F0F\u7F85\u99AC\u5B57" }, { id: "4", title: "\u9ED1\u672C\u5F0F\u7F85\u99AC\u5B57" }], defaults: ["0"] }],
  tables: { orthography_ct_finals: [["aa", "aa", "a", "a", "a"], ["aai", "aai", "aai", "aai", "ai"], ["aau", "aau", "aau", "aau", "au"], ["aam", "aam", "aam", "aam", "am"], ["aan", "aan", "aan", "aan", "an"], ["aang", "aang", "aang", "aang", "a\u014B"], ["aap", "aap", "aap", "aap", "ap"], ["aat", "aat", "aat", "aat", "at"], ["aak", "aak", "aak", "aak", "ak"], ["ai", "ai", "ai", "ai", "\u0250i"], ["au", "au", "au", "au", "\u0250u"], ["am", "am", "am", "am", "\u0250m"], ["an", "an", "an", "an", "\u0250n"], ["ang", "ang", "ang", "ang", "\u0250\u014B"], ["ap", "ap", "ap", "ap", "\u0250p"], ["at", "at", "at", "at", "\u0250t"], ["ak", "ak", "ak", "ak", "\u0250k"], ["e", "e", "e", "e", "\u025B"], ["ei", "ei", "ei", "ei", "ei"], ["eu", "eu", "eo", "eu", "\u025Bu", "#\u4EC5\u9650\u201C\u8ABF\u3001\u6389\u201D\u4E8C\u5B57\u5F02\u8BFB\u3002\u8036\u9C81\u4E0E\u5218\u9521\u7965\u5F0F\u62FC\u97F3\u4E2D\u65E0\u6B64\u97F5\u6BCD\u3002\u5218\u9521\u7965\u5F0F\u62FC\u97F3\u6682\u7528eu\u3002\u8036\u9C81\u5F0F\u62FC\u97F3\u4E2Deu\u5DF2\u88AB\u201C\u9774\u201D\u5B57\u7684\u97F5\u6BCD\u5360\u7528\uFF0C\u6682\u7528eo\u3002"], ["em", "em", "em", "em", "\u025Bm", "#\u4EC5\u9650\u201C\u8210\u201D\u5B57\u5F02\u8BFB\uFF0C\u8036\u9C81\u4E0E\u5218\u9521\u7965\u5F0F\u62FC\u97F3\u6682\u7528em"], ["eng", "eng", "eng", "eng", "\u025B\u014B"], ["ep", "ep", "ep", "ep", "\u025Bp", "#\u4EC5\u9650\u201C\u593E\u201D\u5B57\u5F02\u8BFB\uFF0C\u8036\u9C81\u4E0E\u5218\u9521\u7965\u5F0F\u62FC\u97F3\u6682\u7528ep"], ["ek", "ek", "ek", "ek", "\u025Bk"], ["i", "i", "i", "i", "i"], ["iu", "iu", "iu", "iu", "iu"], ["im", "im", "im", "im", "im"], ["in", "in", "in", "in", "in"], ["ing", "ing", "ing", "ing", "\u026A\u014B"], ["ip", "ip", "ip", "ip", "ip"], ["it", "it", "it", "it", "it"], ["ik", "ik", "ik", "ik", "\u026Ak"], ["o", "o", "o", "oh", "\u0254"], ["oi", "oi", "oi", "oi", "\u0254i"], ["ou", "ou", "ou", "o", "ou"], ["on", "on", "on", "on", "\u0254n"], ["ong", "ong", "ong", "ong", "\u0254\u014B"], ["ot", "ot", "ot", "ot", "\u0254t"], ["ok", "ok", "ok", "ok", "\u0254k"], ["oe", "oe", "eu", "euh", "\u0153"], ["oeng", "oeng", "eung", "eung", "\u0153\u014B"], ["oek", "oek", "euk", "euk", "\u0153k"], ["eoi", "oey", "eui", "ui", "\u0275y"], ["eon", "oen", "eun", "un", "\u0275n"], ["eot", "oet", "eut", "ut", "\u0275t"], ["u", "u", "u", "oo", "u"], ["ui", "ui", "ui", "ooi", "ui"], ["un", "un", "un", "oon", "un"], ["ung", "ung", "ung", "ung", "\u028A\u014B"], ["ut", "ut", "ut", "oot", "ut"], ["uk", "uk", "uk", "uk", "\u028Ak"], ["yu", "y", "yu", "ue", "y"], ["yun", "yn", "yun", "uen", "yn"], ["yut", "yt", "yut", "uet", "yt"], ["m", "m", "m", "m", "m\u0329"], ["ng", "ng", "ng", "ng", "\u014B\u030D"]], orthography_pu_pinyin: [["\u0101", "a", "1"], ["\xE1", "a", "2"], ["\u01CE", "a", "3"], ["\xE0", "a", "4"], ["\u014D", "o", "1"], ["\xF3", "o", "2"], ["\u01D2", "o", "3"], ["\xF2", "o", "4"], ["\u0113", "e", "1"], ["\xE9", "e", "2"], ["\u011B", "e", "3"], ["\xE8", "e", "4"], ["\xEA\u0304", "\xEA", "1"], ["\u1EBF", "\xEA", "2"], ["\xEA\u030C", "\xEA", "3"], ["\u1EC1", "\xEA", "4"], ["\u012B", "i", "1"], ["\xED", "i", "2"], ["\u01D0", "i", "3"], ["\xEC", "i", "4"], ["\u016B", "u", "1"], ["\xFA", "u", "2"], ["\u01D4", "u", "3"], ["\xF9", "u", "4"], ["\u01D6", "v", "1"], ["\u01D8", "v", "2"], ["\u01DA", "v", "3"], ["\u01DC", "v", "4"], ["\xFC", "v", "_"], ["\u1E3F", "m", "2"], ["\u0144", "n", "2"], ["\u0148", "n", "3"], ["\u01F9", "n", "4"], ["\u0304", "_", "1"], ["\u0301", "_", "2"], ["\u030C", "_", "3"], ["\u0300", "_", "4"]], orthography_vn: [["\xE0", "a", "f"], ["\u1EA3", "a", "r"], ["\xE3", "a", "x"], ["\xE1", "a", "s"], ["\u1EA1", "a", "j"], ["\u0103", "aw", "_"], ["\u1EB1", "aw", "f"], ["\u1EB3", "aw", "r"], ["\u1EB5", "aw", "x"], ["\u1EAF", "aw", "s"], ["\u1EB7", "aw", "j"], ["\xE2", "aa", "_"], ["\u1EA7", "aa", "f"], ["\u1EA9", "aa", "r"], ["\u1EAB", "aa", "x"], ["\u1EA5", "aa", "s"], ["\u1EAD", "aa", "j"], ["\xE8", "e", "f"], ["\u1EBB", "e", "r"], ["\u1EBD", "e", "x"], ["\xE9", "e", "s"], ["\u1EB9", "e", "j"], ["\xEA", "ee", "_"], ["\u1EC1", "ee", "f"], ["\u1EC3", "ee", "r"], ["\u1EC5", "ee", "x"], ["\u1EBF", "ee", "s"], ["\u1EC7", "ee", "j"], ["\xEC", "i", "f"], ["\u1EC9", "i", "r"], ["\u0129", "i", "x"], ["\xED", "i", "s"], ["\u1ECB", "i", "j"], ["\xF2", "o", "f"], ["\u1ECF", "o", "r"], ["\xF5", "o", "x"], ["\xF3", "o", "s"], ["\u1ECD", "o", "j"], ["\xF4", "oo", "_"], ["\u1ED3", "oo", "f"], ["\u1ED5", "oo", "r"], ["\u1ED7", "oo", "x"], ["\u1ED1", "oo", "s"], ["\u1ED9", "oo", "j"], ["\u01A1", "ow", "_"], ["\u1EDD", "ow", "f"], ["\u1EDF", "ow", "r"], ["\u1EE1", "ow", "x"], ["\u1EDB", "ow", "s"], ["\u1EE3", "ow", "j"], ["\xF9", "u", "f"], ["\u1EE7", "u", "r"], ["\u0169", "u", "x"], ["\xFA", "u", "s"], ["\u1EE5", "u", "j"], ["\u01B0", "uw", "_"], ["\u1EEB", "uw", "f"], ["\u1EED", "uw", "r"], ["\u1EEF", "uw", "x"], ["\u1EE9", "uw", "s"], ["\u1EF1", "uw", "j"], ["\u1EF3", "y", "f"], ["\u1EF7", "y", "r"], ["\u1EF9", "y", "x"], ["\xFD", "y", "s"], ["\u1EF5", "y", "j"], ["\u0111", "dd", "_"]], orthography_ct_initials: [["b", "b", "b", "b", "p"], ["c", "ts", "ch", "ch", "ts\u02B0"], ["d", "d", "d", "d", "t"], ["f", "f", "f", "f", "f"], ["g", "g", "g", "g", "k"], ["gw", "gw", "gw", "gw", "k\u02B7"], ["h", "h", "h", "h", "h"], ["j", "j", "y", "y", "j"], ["k", "k", "k", "k", "k\u02B0"], ["kw", "kw", "kw", "kw", "k\u02B7\u02B0"], ["l", "l", "l", "l", "l"], ["m", "m", "m", "m", "m"], ["n", "n", "n", "n", "n"], ["ng", "ng", "ng", "ng", "\u014B"], ["p", "p", "p", "p", "p\u02B0"], ["s", "s", "s", "s", "s"], ["t", "t", "t", "t", "t\u02B0"], ["w", "w", "w", "w", "w"], ["z", "dz", "j", "j", "ts"]], orthography_jp: [["\u3042", "\u30A2", "a", "a", "a"], ["\u3044", "\u30A4", "i", "i", "i"], ["\u3046", "\u30A6", "u", "u", "u"], ["\u3048", "\u30A8", "e", "e", "e"], ["\u304A", "\u30AA", "o", "o", "o"], ["\u3084", "\u30E4", "ya", "ya", "ja"], ["\u3086", "\u30E6", "yu", "yu", "ju"], ["\u3088", "\u30E8", "yo", "yo", "jo"], ["\u304B", "\u30AB", "ka", "ka", "ka"], ["\u304D", "\u30AD", "ki", "ki", "ki"], ["\u304F", "\u30AF", "ku", "ku", "ku"], ["\u3051", "\u30B1", "ke", "ke", "ke"], ["\u3053", "\u30B3", "ko", "ko", "ko"], ["\u304D\u3083", "\u30AD\u30E3", "kya", "kya", "kja"], ["\u304D\u3085", "\u30AD\u30E5", "kyu", "kyu", "kju"], ["\u304D\u3087", "\u30AD\u30E7", "kyo", "kyo", "kjo"], ["\u3055", "\u30B5", "sa", "sa", "sa"], ["\u3057", "\u30B7", "si", "shi", "\u0255i"], ["\u3059", "\u30B9", "su", "su", "su"], ["\u305B", "\u30BB", "se", "se", "se"], ["\u305D", "\u30BD", "so", "so", "so"], ["\u3055\u309A", "\u30B5\u309A", "tsa", "tsa", "tsa"], ["\u3057\u309A", "\u30B7\u309A", "tsi", "tsi", "tsi"], ["\u3059\u309A", "\u30B9\u309A", "tsu", "tsu", "tsu"], ["\u305B\u309A", "\u30BB\u309A", "tse", "tse", "tse"], ["\u305D\u309A", "\u30BD\u309A", "tso", "tso", "tso"], ["\u3057\u3083", "\u30B7\u30E3", "sya", "sha", "\u0255a"], ["\u3057\u3085", "\u30B7\u30E5", "syu", "shu", "\u0255u"], ["\u3057\u3087", "\u30B7\u30E7", "syo", "sho", "\u0255o"], ["\u305F", "\u30BF", "ta", "ta", "ta"], ["\u3061", "\u30C1", "ti", "chi", "t\u0255i"], ["\u3064", "\u30C4", "tu", "tsu", "tsu"], ["\u3066", "\u30C6", "te", "te", "te"], ["\u3068", "\u30C8", "to", "to", "to"], ["\u3061\u3083", "\u30C1\u30E3", "tya", "cha", "t\u0255a"], ["\u3061\u3085", "\u30C1\u30E5", "tyu", "chu", "t\u0255u"], ["\u3061\u3087", "\u30C1\u30E7", "tyo", "cho", "t\u0255o"], ["\u306A", "\u30CA", "na", "na", "na"], ["\u306B", "\u30CB", "ni", "ni", "ni"], ["\u306C", "\u30CC", "nu", "nu", "nu"], ["\u306D", "\u30CD", "ne", "ne", "ne"], ["\u306E", "\u30CE", "no", "no", "no"], ["\u306B\u3083", "\u30CB\u30E3", "nya", "nya", "nja"], ["\u306B\u3085", "\u30CB\u30E5", "nyu", "nyu", "nju"], ["\u306B\u3087", "\u30CB\u30E7", "nyo", "nyo", "njo"], ["\u306F", "\u30CF", "ha", "ha", "ha"], ["\u3072", "\u30D2", "hi", "hi", "hi"], ["\u3075", "\u30D5", "hu", "fu", "fu"], ["\u3078", "\u30D8", "he", "he", "he"], ["\u307B", "\u30DB", "ho", "ho", "ho"], ["\u3072\u3083", "\u30D2\u30E3", "hya", "hya", "hja"], ["\u3072\u3085", "\u30D2\u30E5", "hyu", "hyu", "hju"], ["\u3072\u3087", "\u30D2\u30E7", "hyo", "hyo", "hjo"], ["\u307E", "\u30DE", "ma", "ma", "ma"], ["\u307F", "\u30DF", "mi", "mi", "mi"], ["\u3080", "\u30E0", "mu", "mu", "mu"], ["\u3081", "\u30E1", "me", "me", "me"], ["\u3082", "\u30E2", "mo", "mo", "mo"], ["\u307F\u3083", "\u30DF\u30E3", "mya", "mya", "mja"], ["\u307F\u3085", "\u30DF\u30E5", "myu", "myu", "mju"], ["\u307F\u3087", "\u30DF\u30E7", "myo", "myo", "mjo"], ["\u3089", "\u30E9", "ra", "ra", "\u027Ea"], ["\u308A", "\u30EA", "ri", "ri", "\u027Ei"], ["\u308B", "\u30EB", "ru", "ru", "\u027Eu"], ["\u308C", "\u30EC", "re", "re", "\u027Ee"], ["\u308D", "\u30ED", "ro", "ro", "\u027Eo"], ["\u308A\u3083", "\u30EA\u30E3", "rya", "rya", "\u027Eja"], ["\u308A\u3085", "\u30EA\u30E5", "ryu", "ryu", "\u027Eju"], ["\u308A\u3087", "\u30EA\u30E7", "ryo", "ryo", "\u027Ejo"], ["\u308F", "\u30EF", "wa", "wa", "wa"], ["\u3090", "\u30F0", "wi", "wi", "wi"], ["\u3091", "\u30F1", "we", "we", "we"], ["\u3092", "\u30F2", "wo", "wo", "wo"], ["\u3090\u3083", "\u30F0\u30E3", "wya", "wya", "wja"], ["\u3090\u3085", "\u30F0\u30E5", "wyu", "wyu", "wju"], ["\u3090\u3087", "\u30F0\u30E7", "wyo", "wyo", "wjo"], ["\u304C", "\u30AC", "ga", "ga", "\u0261a"], ["\u304E", "\u30AE", "gi", "gi", "\u0261i"], ["\u3050", "\u30B0", "gu", "gu", "\u0261u"], ["\u3052", "\u30B2", "ge", "ge", "\u0261e"], ["\u3054", "\u30B4", "go", "go", "\u0261o"], ["\u304E\u3083", "\u30AE\u30E3", "gya", "gya", "\u0261ja"], ["\u304E\u3085", "\u30AE\u30E5", "gyu", "gyu", "\u0261ju"], ["\u304E\u3087", "\u30AE\u30E7", "gyo", "gyo", "\u0261jo"], ["\u3056", "\u30B6", "za", "za", "za"], ["\u3058", "\u30B8", "zi", "ji", "\u0291i"], ["\u305A", "\u30BA", "zu", "zu", "zu"], ["\u305C", "\u30BC", "ze", "ze", "ze"], ["\u305E", "\u30BE", "zo", "zo", "zo"], ["\u3058\u3083", "\u30B8\u30E3", "zya", "ja", "\u0291a"], ["\u3058\u3085", "\u30B8\u30E5", "zyu", "ju", "\u0291u"], ["\u3058\u3087", "\u30B8\u30E7", "zyo", "jo", "\u0291o"], ["\u3060", "\u30C0", "da", "da", "da"], ["\u3062", "\u30C2", "di", "dji", "d\u0291i"], ["\u3065", "\u30C5", "du", "dzu", "dzu"], ["\u3067", "\u30C7", "de", "de", "de"], ["\u3069", "\u30C9", "do", "do", "do"], ["\u3062\u3083", "\u30C2\u30E3", "dya", "dja", "d\u0291a"], ["\u3062\u3085", "\u30C2\u30E5", "dyu", "dju", "d\u0291u"], ["\u3062\u3087", "\u30C2\u30E7", "dyo", "djo", "d\u0291o"], ["\u3070", "\u30D0", "ba", "ba", "ba"], ["\u3073", "\u30D3", "bi", "bi", "bi"], ["\u3076", "\u30D6", "bu", "bu", "bu"], ["\u3079", "\u30D9", "be", "be", "be"], ["\u307C", "\u30DC", "bo", "bo", "bo"], ["\u3073\u3083", "\u30D3\u30E3", "bya", "bya", "bja"], ["\u3073\u3085", "\u30D3\u30E5", "byu", "byu", "bju"], ["\u3073\u3087", "\u30D3\u30E7", "byo", "byo", "bjo"], ["\u3071", "\u30D1", "pa", "pa", "pa"], ["\u3074", "\u30D4", "pi", "pi", "pi"], ["\u3077", "\u30D7", "pu", "pu", "pu"], ["\u307A", "\u30DA", "pe", "pe", "pe"], ["\u307D", "\u30DD", "po", "po", "po"], ["\u3074\u3083", "\u30D4\u30E3", "pya", "pya", "pja"], ["\u3074\u3085", "\u30D4\u30E5", "pyu", "pyu", "pju"], ["\u3074\u3087", "\u30D4\u30E7", "pyo", "pyo", "pjo"], ["\u304F\u308E", "\u30AF\u30EE", "kwa", "kwa", "kwa"], ["\u304F\u3090", "\u30AF\u30F0", "kwi", "kwi", "kwi"], ["\u304F\u3091", "\u30AF\u30F1", "kwe", "kwe", "kwe"], ["\u304F\u3092", "\u30AF\u30F2", "kwo", "kwo", "kwo"], ["\u304F\u3090\u3083", "\u30AF\u30F0\u30E3", "kwya", "kwya", "kwja"], ["\u304F\u3090\u3085", "\u30AF\u30F0\u30E5", "kwyu", "kwyu", "kwju"], ["\u304F\u3090\u3087", "\u30AF\u30F0\u30E7", "kwyo", "kwyo", "kwjo"], ["\u3050\u308E", "\u30B0\u30EE", "gwa", "gwa", "\u0261wa"], ["\u3050\u3090", "\u30B0\u30F0", "gwi", "gwi", "\u0261wi"], ["\u3050\u3091", "\u30B0\u30F1", "gwe", "gwe", "\u0261we"], ["\u3050\u3092", "\u30B0\u30F2", "gwo", "gwo", "\u0261wo"], ["\u3050\u3090\u3083", "\u30B0\u30F0\u30E3", "gwya", "gwya", "\u0261wja"], ["\u3050\u3090\u3085", "\u30B0\u30F0\u30E5", "gwyu", "gwyu", "\u0261wju"], ["\u3050\u3090\u3087", "\u30B0\u30F0\u30E7", "gwyo", "gwyo", "\u0261wjo"], ["\u3093", "\u30F3", "n", "n", "n"], ["\u3063", "\u30C3", "q", "q", "\u0294"], ["\u25E6", "\u25E6", "-", "-", "-"], ["\u309D", "\u30FD", "-", "-", "\u02D0"], ["\u309E", "\u30FE", "-", "-", "\u02D0"]], orthography_pu_bopomofo: [["\u3105", "b"], ["\u3106", "p"], ["\u3107", "m", "m"], ["\u3108", "f"], ["\u3109", "d"], ["\u310A", "t"], ["\u310B", "n", "n"], ["\u310C", "l"], ["\u310D", "g"], ["\u310E", "k"], ["\u310F", "h"], ["\u3110", "j"], ["\u3111", "q"], ["\u3112", "x"], ["\u3113", "zh", "zhi"], ["\u3114", "ch", "chi"], ["\u3115", "sh", "shi"], ["\u3116", "r", "ri"], ["\u3117", "z", "zi"], ["\u3118", "c", "ci"], ["\u3119", "s", "si"], ["\u312B", "ng", "ng"], ["\u311A", "a", "a"], ["\u311B", "o", "o"], ["\u311C", "e", "e"], ["\u3127", "i", "yi"], ["\u3128", "u", "wu"], ["\u3129", "v", "yu"], ["\u311E", "ai", "ai"], ["\u311F", "ei", "ei"], ["\u311D", "ea", "ea"], ["\u3120", "ao", "ao"], ["\u3121", "ou", "ou"], ["\u3122", "an", "an"], ["\u3123", "en", "en"], ["\u3124", "ang", "ang"], ["\u3125", "eng", "eng"], ["\u3126", "er", "er"], ["\u3127\u311A", "ia", "ya"], ["\u3127\u311B", "io", "yo"], ["\u3127\u311D", "ie", "ye"], ["\u3127\u3120", "iao", "yao"], ["\u3127\u3121", "iu", "you"], ["\u3127\u3122", "ian", "yan"], ["\u3127\u3123", "in", "yin"], ["\u3127\u3124", "iang", "yang"], ["\u3127\u3125", "ing", "ying"], ["\u3128\u311A", "ua", "wa"], ["\u3128\u311B", "uo", "wo"], ["\u3128\u311E", "uai", "wai"], ["\u3128\u311F", "ui", "wei"], ["\u3128\u3122", "uan", "wan"], ["\u3128\u3123", "un", "wen"], ["\u3128\u3124", "uang", "wang"], ["\u3128\u3125", "ong", "weng"], ["\u3129\u311D", "ve", "yue"], ["\u3129\u3122", "van", "yuan"], ["\u3129\u3123", "vn", "yun"], ["\u3129\u3125", "iong", "yong"], ["\u02CA", "2"], ["\u02C7", "3"], ["\u02CB", "4"], ["\u02D9", "_"]] },
  rules: { Mandarin: [["replace", "yu", "v"], ["replace", "y", "i"], ["replace", "ii", "i"], ["replace", "v", "y"], ["replaceFirst", "^([jqx])u", "$1y"], ["replaceFirst", "([zcs])i", "$1\u027F"], ["replaceFirst", "([zcs]h|r)i", "$1\u0285"], ["replace", "w", "u"], ["replace", "uu", "u"], ["replace", "un", "uen"], ["replace", "ui", "uei"], ["replace", "iu", "iou"], ["replaceFirst", "([iy])e$", "$1\u025B"], ["replace", "ea", "\u025B"], ["replaceFirst", "e$", "\u0264"], ["replace", "er", "\u025A"], ["replace", "en", "\u0259n"], ["replace", "ao", "au"], ["replaceFirst", "ian$", "i\u025Bn"], ["replace", "ong", "u\u014B"], ["replace", "ng", "\u014B"], ["replace", "p", "p\u02B0"], ["replace", "t", "t\u02B0"], ["replace", "k", "k\u02B0"], ["replace", "b", "p"], ["replace", "d", "t"], ["replace", "g", "k"], ["replace", "zh", "t\u0282"], ["replace", "ch", "t\u0282\u02B0"], ["replace", "sh", "\u0282"], ["replace", "r", "\u027B"], ["replace", "z", "ts"], ["replace", "c", "ts\u02B0"], ["replace", "j", "t\u0255"], ["replace", "q", "t\u0255\u02B0"], ["replace", "x", "\u0255"], ["replace", "h", "x"], ["replaceFirst", "^x([mn\u014B])$", "h$1"], ["replaceFirst", "^h?[mn]$", "$0\u0329"], ["replaceFirst", "^h?\u014B$", "$0\u030D"]], Korean: [["replace", "t", "t\u02B0"], ["replace", "d", "t"], ["replace", "j", "t\u0255"], ["replace", "y", "j"], ["replace", "ch", "t\u0255\u02B0"], ["replace", "r", "\u027E"], ["replace", "ng", "\u014B"], ["replace", "p", "p\u02B0"], ["replace", "b", "p"], ["replace", "kk", "K"], ["replace", "k", "k\u02B0"], ["replace", "g", "k"], ["replace", "K", "k\u0348"], ["replace", "ss", "S"], ["replace", "S", "s\u0348"], ["replaceFirst", "\u02B0$", ""], ["replace", "ae", "\u025B"], ["replace", "oe", "\xF8"], ["replace", "eo", "\u028C"], ["replace", "eu", "\u026F"], ["replace", "ui", "\u0270i"], ["replace", "wi", "y"]], Vietnamese: [["replace", "b", "\u0253"], ["replace", "dd", "\u0257"], ["replace", "d", "z"], ["replace", "ph", "f"], ["replace", "gi", "z"], ["replaceFirst", "^gh?", "\u0263"], ["replace", "x", "s"], ["replace", "kh", "x"], ["replaceFirst", "^[cq]([^h])", "k$1"], ["replaceFirst", "^nh", "\u0272"], ["replace", "ngh", "\u014B"], ["replace", "ng", "\u014B"], ["replace", "th", "t\u02B0"], ["replaceFirst", "^ch", "t\u0255"], ["replace", "tr", "t\u0255"], ["replaceFirst", "^r", "z"], ["replace", "gi", "z"], ["replace", "\u0282", "s"], ["replace", "nh", "\u014B\u031F"], ["replaceFirst", "c$", "k"], ["replaceFirst", "ch$", "k\u031F"], ["replace", "y", "i"], ["replaceFirst", "o([ae])", "u$1"], ["replace", "aa", "\u0259"], ["replace", "aw", "\u0103"], ["replace", "a", "a\u02D0"], ["replace", "\u0103", "a"], ["replace", "ee", "\xEA"], ["replace", "e", "\u025B"], ["replace", "\xEA", "e"], ["replace", "uw", "\u0268"], ["replace", "ow", "\u0259\u02D0"], ["replace", "oo", "\xF4"], ["replace", "o", "\u0254"], ["replace", "\xF4", "o"], ["replace", "ie", "i\u0259"], ["replaceFirst", "([iu\u0268])a$", "$1\u0259"], ["replace", "\u0268\u0259\u02D0", "\u0268\u0259"], ["replace", "uo", "u\u0259"], ["replaceFirst", "([a\u02D0\u0259e\u025Bi\u0268])[u\u0254]$", "$1w"], ["replaceFirst", "([uo\u0254]k)", "$1p"]], Minnan: [["replace", "oo", "\u0254"], ["replaceFirst", "o(k|ng)", "\u0254$1"], ["replace", "o", "\u0259"], ["replaceFirst", "^(p|t|k|ts)h", "$1\u02B0"], ["replace", "ng", "\u014B"], ["replace", "j", "dz"], ["replaceFirst", "^g", "\u0261"], ["replaceFirst", "h$", "\u0294"], ["replace", "nn", "\u0303"]] }
};

// ../web/src/edition/formats.js
var rows = (key) => ReadingFormatsData_default.tables["orthography_" + key];
function bidirectional(key) {
  let map = {};
  for (let r of rows(key))
    map[r[0]] = r[1] + r[2], map[r[1] + r[2]] = r[0];
  return map;
}
var pinyin = bidirectional("pu_pinyin"), vietnamese = bidirectional("vn");
var specs = ReadingFormatsData_default.specs, keys = { \u{5ee3}\u{97fb}: "mc_display", \u{4e2d}\u{5510}: "zt_display", \u{4e2d}\u{539f}\u{97f3}\u{97fb}: "zyyy_display", \u{666e}\u{901a}\u{8a71}: "mandarin_display", \u{570b}\u{8a9e}: "mandarin_display", \u{9999}\u{6e2f}: "cantonese_romanization", \u{9ad8}\u{96c4}: "minnan_display", \u{6771}\u{5e72}\u{7518}\u{8085}\u{8a71}: "dgy_display", \u{8d8a}\u{5357}: "vietnamese_tone_position", \u{671d}\u{9bae}: "korean_display", ...Object.fromEntries(["\u65E5\u8A9E\u5433\u97F3", "\u65E5\u8A9E\u6F22\u97F3", "\u65E5\u8A9E\u5510\u97F3", "\u65E5\u8A9E\u6163\u7528\u97F3", "\u65E5\u8A9E\u672A\u6B78\u985E\u5B57\u97F3"].map((n) => [n, "japanese_display"])) };

// ../web/src/edition/searchMatch.js
function nfc(s) {
  return /[\uf900-\ufaff\u{2f800}-\u{2fa1f}]/u.test(s) ? s.replace(/[^\uf900-\ufaff\u{2f800}-\u{2fa1f}]+/gu, (t) => t.normalize("NFC")) : s.normalize("NFC");
}
var traditional = new RegExp("[" + Object.keys(t2s_char_default2).join("") + "]", "gu"), digits = "\u2070\xB9\xB2\xB3\u2074\u2075\u2076\u2077\u2078\u2079";
var fold = (text) => text.replace(/\u0261/g, "g").replace(/[\u2070\u00B9\u00B2\u00B3\u2074\u2075\u2076\u2077\u2078\u2079]/g, (c) => digits.indexOf(c)), simplify = (text) => text.replace(traditional, (c) => t2s_char_default2[c]), wordKey = (text) => nfc(fold(simplify(text)).toLowerCase()), wordTerm = (text) => [
  wordKey(text),
  nfc(fold(text)),
  /^[A-Z]{2,}$/.test(text)
], wordFields = ([head, ipa, note, spelling]) => [
  wordKey([head, note, spelling].join(`
`)),
  nfc(fold(ipa || ""))
];
function wordContains(fields, terms) {
  for (let [plain, ipa, caps] of terms)
    if (!fields[0].includes(plain) && !fields[1].includes(ipa) && !(caps && fields[1].includes(plain)))
      return !1;
  return !0;
}
var layouts = new Map(specs.filter((s) => s.multiple).map((s) => [s.id, s]));

// src/services/wordMatch.ts
var indexFor = perSnapshot((db) => {
  let rows = [], ids = [];
  for (let r of db.query("select rowid id,head,ipa,note,spelling from words order by rowid").iterate())
    rows.push(wordFields([r.head, r.ipa, r.note, r.spelling])), ids.push(r.id);
  return { rows, ids, last: "", json: "[]" };
});
function matchingWordIds(db, text) {
  let index = indexFor(db), terms = [...new Set(text.trim().split(/\s+/u))].map(wordTerm).sort((a, b) => b[0].length - a[0].length), key = JSON.stringify(terms);
  if (index.last !== key) {
    let matched = [];
    for (let i = 0;i < index.rows.length; i++) {
      if (!wordContains(index.rows[i], terms))
        continue;
      matched.push(index.ids[i]);
    }
    index.json = JSON.stringify(matched), index.last = key;
  }
  return index.json;
}

// src/services/personalWords.ts
import { inflateSync } from "zlib";
var stateFor = perSnapshot((db) => {
  if (!db.query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='personal_word_index'").get() || !db.query("SELECT 1 FROM personal_word_index WHERE version=1").get())
    return null;
  return { directory: db.query(`SELECT id,point,source,count,
        (SELECT min(rowid) FROM words WHERE archive=a.id) AS first,
        (SELECT max(rowid) FROM words WHERE archive=a.id) AS last
      FROM archives a ORDER BY point`).all(), recent: [] };
});
function candidates(db, terms) {
  let letters = [...new Set(terms.flatMap((term) => [...term]))], rows = db.query("SELECT ch,n FROM personal_postings WHERE ch IN (SELECT value FROM json_each(?)) ORDER BY n").all(JSON.stringify(letters));
  if (rows.length !== letters.length)
    return [];
  let { ch, n } = rows[0], row = db.query("SELECT ids FROM personal_postings WHERE ch=?").get(ch), data = inflateSync(row.ids, { maxOutputLength: n * 4 });
  if (data.length !== n * 4)
    throw Error("\u8BCD\u8868\u68C0\u7D22\u7D22\u5F15\u6821\u9A8C\u5931\u8D25");
  let ids = new Uint32Array(data.buffer, data.byteOffset, n);
  for (let i = 1;i < n; i++)
    ids[i] += ids[i - 1];
  return Array.from(ids);
}
function countsInRanges(ids, archives) {
  function before(bound) {
    let low = 0, high = ids.length;
    while (low < high) {
      let i = Math.floor((low + high) / 2);
      if (ids[i] < bound)
        low = i + 1;
      else
        high = i;
    }
    return low;
  }
  let counts = [], total = 0;
  for (let { point, first, last } of archives) {
    let count = before(last + 1) - before(first);
    if (count)
      counts.push({ point, count });
    total += count;
  }
  return { counts, mapNotes: {}, total };
}
function findRows(db, terms, q, scope) {
  if (!terms.length && q.exact === void 0 && q.sourceOrder && scope?.length === 1) {
    let ids = db.query("SELECT rowid FROM words WHERE archive=? ORDER BY rowid").values(scope[0]);
    return Uint32Array.from(ids, (row) => row[0]);
  }
  let conditions = [], args = [];
  if (q.exact !== void 0)
    conditions.push("w.head=?"), args.push(q.exact);
  else if (terms.length) {
    let ids = candidates(db, terms);
    if (!ids.length)
      return new Uint32Array;
    conditions.push("w.rowid IN (SELECT value FROM json_each(?))"), args.push(JSON.stringify(ids));
  }
  let checked = q.exact === void 0 && terms.length === 1 && [...terms[0]].length === 1;
  for (let term of checked ? [] : terms)
    conditions.push("instr(w.searchable, ?) > 0"), args.push(term);
  if (scope)
    conditions.push("w.archive IN (SELECT value FROM json_each(?))"), args.push(JSON.stringify(scope));
  let order = q.sourceOrder ? "w.rowid" : q.byLanguage ? "a.point,w.head,w.rowid" : "w.head,a.point,w.rowid", sql = `SELECT w.rowid FROM words w JOIN archives a ON a.id=w.archive
    ${conditions.length ? "WHERE " + conditions.join(" AND ") : ""} ORDER BY ${order}`;
  return Uint32Array.from(db.query(sql).values(...args), (row) => row[0]);
}
var fromRows = `FROM json_each(?) j
  CROSS JOIN words w ON w.rowid=j.value
  CROSS JOIN archives a ON a.id=w.archive`;
function summarize(db, match, notes) {
  let key = notes ? "notes" : "summary";
  if (match[key])
    return match[key];
  if (match.notes && !notes)
    return { ...match.notes, mapNotes: {} };
  let sql = notes ? `
    SELECT point, sum(matches) AS count,
      group_concat(CASE WHEN trim(note) <> '' THEN head || '  ' || note END, char(10)) AS notes
    FROM (
      SELECT a.point AS point, w.head AS head, w.note AS note, count(*) AS matches
       ${fromRows} GROUP BY a.point, w.head, w.note ORDER BY a.point, w.head, min(w.rowid)
    ) GROUP BY point ORDER BY point` : `SELECT a.point AS point,count(*) AS count ${fromRows} GROUP BY a.point ORDER BY a.point`, rows = db.query(sql).all(JSON.stringify(Array.from(match.ids))), result = {
    counts: rows.map(({ point, count }) => ({ point, count })),
    mapNotes: Object.fromEntries(rows.filter((row) => row.notes).map((row) => [row.point, row.notes])),
    total: match.ids.length
  };
  if (rows.reduce((size, row) => size + (row.notes?.length || 0), 0) < 500000)
    match[key] = result;
  return result;
}
function searchIndexedWords(db, q, terms, allowAtlas) {
  let state = stateFor(db);
  if (!state)
    return null;
  let points = q.points && new Set(q.points), directory = state.directory.filter((row) => (allowAtlas || row.source !== "\u65B9\u97F3\u5716\u9451") && (!q.source || q.source === row.source) && (!points || points.has(row.point)));
  if (!directory.length)
    return q.countsOnly ? { counts: [], total: 0, mapNotes: {} } : { entries: [], nextCursor: null };
  if (q.countsOnly && !terms.length && q.exact === void 0) {
    let counts = directory.filter((row) => row.count > 0).map(({ point, count }) => ({ point, count }));
    return {
      counts,
      total: counts.reduce((n, row) => n + row.count, 0),
      mapNotes: {}
    };
  }
  if (q.countsOnly && !q.includeMapNotes && q.exact === void 0 && terms.length === 1 && [...terms[0]].length === 1 && directory.every((row) => row.last - row.first + 1 === row.count))
    return countsInRanges(candidates(db, terms), directory);
  let scope = directory.length === state.directory.length ? void 0 : directory.map((row) => row.id), key = JSON.stringify([
    terms,
    q.exact,
    scope,
    !!q.byLanguage,
    !!q.sourceOrder
  ]), idx = state.recent.findIndex((match) => match.key === key), match = idx === -1 ? { key, ids: findRows(db, terms, q, scope) } : state.recent.splice(idx, 1)[0];
  if (match.ids.byteLength <= 4194304) {
    if (state.recent.unshift(match), state.recent.length > 2)
      state.recent.pop();
  }
  if (q.countsOnly)
    return summarize(db, match, !!q.includeMapNotes);
  let offset = q.offset ?? 0, end = offset + (q.exportAll ? 200000 : q.pageSize ?? 50);
  return { entries: db.query(`SELECT a.point, w.head, w.ipa, w.note, w.spelling, a.source AS sources ${fromRows} ORDER BY j.key`).all(JSON.stringify(Array.from(match.ids.subarray(offset, end)))), nextCursor: match.ids.length > end ? end : null };
}

// src/routes/words.ts
var visibleArchives = process.env.SHOW_ATLAS_WORDS === "true" ? "archives" : "(SELECT * FROM archives WHERE source <> '\u65B9\u97F3\u5716\u9451')", db;
function localWords() {
  if (!db)
    db = new Database2(localDatabase("wordlists.sqlite"), { readonly: !0 });
  return db;
}
var wordQuery = t.Object({
  text: t.String(),
  points: t.Optional(t.Array(t.String())),
  exact: t.Optional(t.String()),
  countsOnly: t.Optional(t.Boolean()),
  includeMapNotes: t.Optional(t.Boolean()),
  exportAll: t.Optional(t.Boolean()),
  byLanguage: t.Optional(t.Boolean()),
  sourceOrder: t.Optional(t.Boolean()),
  source: t.Optional(t.Literal("MCPDict")),
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Integer({ minimum: 0 }))
}), overviewCache = /* @__PURE__ */ new WeakMap;
function overviewCounts(database, points) {
  let { version, changes } = database.query("SELECT data_version AS version, total_changes() AS changes FROM pragma_data_version").get(), cache = overviewCache.get(database);
  if (!cache || cache.version !== version || cache.changes !== changes)
    cache = { version, changes, counts: /* @__PURE__ */ new Map }, overviewCache.set(database, cache);
  let scope = points && new Set(points), directory = database.query(`SELECT DISTINCT point FROM ${visibleArchives} ORDER BY point`).all(), countPoint = database.query(`
    SELECT count(*) AS n FROM (
      SELECT DISTINCT w.head,w.ipa,w.note,w.spelling
      FROM ${visibleArchives} a CROSS JOIN words w ON w.archive=a.id
      WHERE a.point=?
    )
  `), counts = [], total = 0;
  for (let { point } of directory) {
    if (scope && !scope.has(point))
      continue;
    let count = cache.counts.get(point);
    if (count === void 0)
      count = countPoint.get(point).n, cache.counts.set(point, count);
    if (count)
      counts.push({ point, count });
    total += count;
  }
  return { counts, total, mapNotes: {} };
}
function searchWords(database, body) {
  let terms = body.text.trim().split(/\s+/).filter(Boolean), args = [];
  if (personalSearch && !terms.length) {
    let indexed = searchIndexedWords(database, body, args, visibleArchives === "archives");
    if (indexed)
      return indexed;
  }
  if (body.countsOnly && !terms.length && body.exact === void 0 && !body.source)
    return overviewCounts(database, body.points);
  let clauses = [];
  if (terms.length)
    args.push(matchingWordIds(database, body.text));
  if (body.exact !== void 0)
    clauses.push("w.head = ?"), args.push(body.exact);
  if (body.points)
    clauses.push("a.point IN (SELECT value FROM json_each(?))"), args.push(JSON.stringify(body.points));
  if (body.source)
    clauses.push("a.source = ?"), args.push(body.source);
  let grouped = `
    SELECT a.point, w.head, w.ipa, w.note, w.spelling, group_concat(DISTINCT a.source) AS sources, min(w.rowid) AS position
    FROM ${terms.length ? `json_each(?) j CROSS JOIN words w ON w.rowid=j.value CROSS JOIN ${visibleArchives} a ON a.id=w.archive` : `${visibleArchives} a CROSS JOIN words w ON a.id=w.archive`}
    ${clauses.length ? "WHERE " + clauses.join(" AND ") : ""}
    GROUP BY a.point, w.head, w.ipa, w.note, w.spelling
  `;
  if (body.countsOnly) {
    let sql = body.includeMapNotes && (terms.length || body.exact !== void 0) ? `
      SELECT point, sum(matches) AS count,
        group_concat(CASE WHEN trim(note) <> '' THEN head || '  ' || note END, char(10)) AS notes
      FROM (
        SELECT point, head, note, count(*) AS matches
        FROM (${grouped}) GROUP BY point, head, note ORDER BY point, head, min(position)
      ) GROUP BY point ORDER BY point
    ` : `SELECT point, COUNT(*) AS count FROM (${grouped}) GROUP BY point ORDER BY point`, rows = database.query(sql).all(...args), counts = rows.map(({ point, count }) => ({ point, count })), mapNotes = Object.fromEntries(rows.filter((row) => row.notes).map((row) => [row.point, row.notes]));
    return {
      counts,
      mapNotes,
      total: rows.reduce((sum, row) => sum + row.count, 0)
    };
  }
  let order = body.sourceOrder ? "position" : body.byLanguage ? "point, head, position" : "head, point, position", offset = body.offset ?? 0, limit = body.exportAll ? 200000 : body.pageSize ?? 50, rows = database.query(`
    SELECT point, head, ipa, note, spelling, sources FROM (${grouped})
    ORDER BY ${order} LIMIT ? OFFSET ?
  `).all(...args, limit + 1, offset);
  return {
    entries: rows.slice(0, limit),
    nextCursor: rows.length > limit ? offset + limit : null
  };
}
var wordRoutes = new Elysia({ prefix: "/words" }).get("/tables", () => localWords().query(`
    SELECT point, source, count, metadata FROM ${visibleArchives} ORDER BY point, source
  `).all().map((row) => ({ ...row, metadata: JSON.parse(row.metadata) }))).post("/search", ({ body }) => searchWords(localWords(), body), {
  body: wordQuery
});
// src/utils/radical-forms.json
var radical_forms_default = {
  "\u2E84": "\u4E59",
  "\u2E86": "\u5182",
  "\u2E88": "\u5200",
  "\u2E8A": "\u535C",
  "\u2E8C": "\u5C0F",
  "\u2E95": "\u5F50",
  "\u2E97": "\u5FC3",
  "\u2E9C": "\u5183",
  "\u2EA9": "\u7389",
  "\u2EAC": "\u793A",
  "\u2EB3": "\u7F51",
  "\u2EB6": "\u7F8A",
  "\u2EB7": "\u7F8A",
  "\u2EB8": "\u7F8A",
  "\u2EBB": "\u807F",
  "\u2EBE": "\u8278",
  "\u2ECC": "\u8FB5",
  "\u2ECD": "\u8FB5",
  "\u2ECF": "\u9091",
  "\u2ED6": "\u961C",
  "\u2ED7": "\u96E8",
  "\u31C4": "\u4E59",
  "\u31C6": "\uD840\uDCCC",
  "\u31C8": "\u4E59",
  "\u31D2": "\u4E3F",
  \u{3400}: "\u4E1A",
  \u{3479}: "\u6703",
  \u{34c1}: "\u7F51",
  \u{353e}: "\u5369",
  \u{3686}: "\u590D",
  \u{3694}: "\u5E78",
  \u{37b7}: "\uD844\uDE5A",
  \u{3829}: "\u5DDF",
  \u{38fa}: "\u5FC3",
  \u{3951}: "\uD849\uDF4A",
  \u{39ae}: "\u6214",
  \u{3b30}: "\u81FE",
  \u{3c7f}: "\uD84E\uDE8A",
  \u{43fb}: "\u80FD",
  \u{4db9}: "\u5C6E",
  \u{4e17}: "\u4E16",
  \u{4e1c}: "\u6771",
  \u{4e22}: "\u4E1F",
  \u{4e2c}: "\u723F",
  \u{4e2f}: "\u4E30",
  \u{4e37}: "\u516B",
  \u{4e42}: "\u3405",
  \u{4e46}: "\u4E45",
  \u{4e48}: "\u5E7A",
  \u{4e49}: "\u53C9",
  \u{4e4c}: "\u70CF",
  \u{4e57}: "\u4E58",
  \u{4e5a}: "\u4E59",
  \u{4e80}: "\u9F9C",
  \u{4e87}: "\u4E2A",
  \u{4e89}: "\u722D",
  \u{4e8f}: "\u4E8E",
  \u{4e90}: "\u4E8E",
  \u{4e9c}: "\u4E9E",
  \u{4ebb}: "\u4EBA",
  \u{4ebe}: "\u4EA1",
  \u{4f65}: "\u50C9",
  \u{513f}: "\u4EBA",
  \u{5142}: "\u65E1",
  \u{514a}: "\u514C",
  \u{514e}: "\u5154",
  \u{5151}: "\u514C",
  \u{5156}: "\u5157",
  \u{5166}: "\u4EA1",
  \u{516a}: "\u4FDE",
  \u{5184}: "\u5189",
  \u{5185}: "\u5167",
  \u{5188}: "\u7F51",
  \u{518c}: "\u518A",
  \u{518f}: "\u56E7",
  \u{5196}: "\u5182",
  \u{51ab}: "\u4ECC",
  \u{51e2}: "\u51E3",
  \u{5202}: "\u5200",
  \u{5204}: "\u5203",
  \u{522b}: "\u5225",
  \u{5300}: "\u52FB",
  \u{5338}: "\u531A",
  \u{5364}: "\u9E75",
  \u{537d}: "\u5373",
  \u{53bf}: "\u770C",
  \u{53d0}: "\u72AE",
  \u{53dc}: "\u53DF",
  \u{5415}: "\u5442",
  \u{541e}: "\u5451",
  \u{5434}: "\u5433",
  \u{543f}: "\u544A",
  \u{5449}: "\u5433",
  \u{556c}: "\u55C7",
  \u{56d8}: "\u56DE",
  \u{56ec}: "\u56DE",
  \u{56f1}: "\u56EA",
  \u{5721}: "\u571F",
  \u{5900}: "\u58FD",
  \u{590a}: "\u5902",
  \u{5910}: "\u657B",
  \u{5918}: "\u536F",
  \u{5939}: "\u593E",
  \u{5942}: "\u5950",
  \u{5965}: "\u5967",
  \u{5b51}: "\u5B50",
  \u{5b82}: "\u5197",
  \u{5bae}: "\u5BAB",
  \u{5bc9}: "\u96BA",
  \u{5c12}: "\u5C14",
  \u{5c13}: "\u5C14",
  \u{5c19}: "\u5C1A",
  \u{5c23}: "\u5C22",
  \u{5ddd}: "\u5DDB",
  \u{5df3}: "\u5DF1",
  \u{5dfb}: "\u5377",
  \u{5dff}: "\u5E02",
  \u{5e07}: "\u807F",
  \u{5e75}: "\u5F00",
  \u{5e77}: "\u5E76",
  \u{5f3a}: "\u5F37",
  \u{5f51}: "\u5F50",
  \u{5f55}: "\u5F54",
  \u{5f5e}: "\u5F5D",
  \u{5f66}: "\u5F65",
  \u{5fc4}: "\u5FC3",
  \u{6075}: "\u60E0",
  \u{620b}: "\u6214",
  \u{622f}: "\u6231",
  \u{6237}: "\u6236",
  \u{6238}: "\u6236",
  \u{623c}: "\u536F",
  \u{624c}: "\u624B",
  \u{6535}: "\u6534",
  \u{6559}: "\u654E",
  \u{6589}: "\u9F4A",
  \u{65e3}: "\u65E2",
  \u{6637}: "\uD854\uDC55",
  \u{664b}: "\u6649",
  \u{66f0}: "\u65E5",
  \u{6708}: "\u2EBC",
  \u{6729}: "\u6728",
  \u{672f}: "\u672E",
  \u{6736}: "\u6735",
  \u{6765}: "\u4F86",
  \u{6852}: "\u6851",
  \u{6b6f}: "\u9F52",
  \u{6b7a}: "\u6B79",
  \u{6bbb}: "\u6BBC",
  \u{6bc0}: "\u6BC1",
  \u{6bcc}: "\u6BCB",
  \u{6c35}: "\u6C34",
  "\uDB81\uDC3B": "\u6C34",
  \u{6c3a}: "\u6C34",
  \u{706c}: "\u706B",
  \u{722b}: "\u722A",
  \u{7232}: "\u70BA",
  \u{725c}: "\u725B",
  \u{72ad}: "\u72AC",
  \u{7386}: "\u5179",
  \u{738b}: "\u7389",
  \u{7523}: "\u7522",
  \u{7535}: "\u7533",
  \u{7571}: "\u7559",
  \u{7690}: "\u768B",
  \u{771e}: "\u771F",
  \u{793b}: "\u793A",
  \u{79c3}: "\u79BF",
  \u{7ad2}: "\u5947",
  \u{7ca4}: "\u7CB5",
  \u{7cf9}: "\u7CF8",
  \u{7d76}: "\u7D55",
  \u{7e9f}: "\u7CF8",
  \u{7f52}: "\u7F51",
  \u{7f53}: "\u7F51",
  \u{7f8b}: "\u8288",
  \u{8089}: "\u2EBC",
  \u{8131}: "\u812B",
  \u{81ef}: "\u768B",
  \u{820e}: "\u820D",
  \u{8279}: "\u8278",
  \u{8332}: "\u5179",
  \u{833b}: "\uD85A\uDF20",
  \u{8657}: "\u865B",
  \u{865a}: "\u865B",
  \u{8846}: "\u773E",
  \u{885e}: "\u885B",
  \u{8864}: "\u8863",
  \u{886e}: "\u889E",
  \u{897f}: "\u897E",
  \u{8980}: "\u897E",
  \u{89c1}: "\u898B",
  \u{8a01}: "\u8A00",
  \u{8ba0}: "\u8A00",
  \u{8cd4}: "\u8CD3",
  \u{8d1d}: "\u8C9D",
  \u{8ece}: "\uD860\uDEA5",
  \u{8f66}: "\u8ECA",
  \u{8fb6}: "\u8FB5",
  \u{9115}: "\u9109",
  \u{91d2}: "\u91D1",
  \u{9485}: "\u91D1",
  \u{9578}: "\u9577",
  \u{957f}: "\u9577",
  \u{95b2}: "\u95B1",
  \u{95e8}: "\u9580",
  \u{961d}: "\u961C",
  \u{9751}: "\u9752",
  \u{9763}: "\u9762",
  \u{97e6}: "\u97CB",
  \u{983d}: "\u9839",
  \u{9854}: "\u984F",
  \u{9875}: "\u9801",
  \u{98ce}: "\u98A8",
  \u{98de}: "\u98DB",
  \u{98e0}: "\u98DF",
  \u{9963}: "\u98DF",
  \u{9a6c}: "\u99AC",
  \u{9ad9}: "\u9AD8",
  \u{9c7c}: "\u9B5A",
  \u{9e1f}: "\u9CE5",
  \u{9ea6}: "\u9EA5",
  \u{9ebd}: "\u9EBC",
  \u{9ec4}: "\u9EC3",
  \u{9ed2}: "\u9ED1",
  \u{9efe}: "\u9EFD",
  \u{9f50}: "\u9F4A",
  \u{9f7f}: "\u9F52",
  \u{9f99}: "\u9F8D",
  \u{9f9f}: "\u9F9C",
  \u{9fb0}: "\u6B62",
  \u{9fb5}: "\u624B",
  \u{9fba}: "\uD842\uDD9D",
  \u{9fbb}: "\u470C",
  \u{2000d}: "\u4E16",
  \u{20015}: "\u4E99",
  \u{2004a}: "\u723D",
  \u{20057}: "\u596D",
  \u{20063}: "\u6236",
  \u{20086}: "\u5382",
  \u{20089}: "\u4EBA",
  \u{2008a}: "\u5200",
  \u{200cf}: "\u4E29",
  \u{200d3}: "\u661C",
  \u{200db}: "\u6236",
  \u{2010c}: "\u4E85",
  \u{2010f}: "\u4E86",
  \u{20120}: "\u4E8C",
  \u{20143}: "\u8863",
  \u{20158}: "\u4EAD",
  \u{20159}: "\u4EAE",
  \u{20162}: "\u6BEB",
  \u{20177}: "\uD866\uDEC3",
  \u{20186}: "\uD871\uDE78",
  \u{201a2}: "\u4EBA",
  \u{2028a}: "\u98DF",
  \u{204db}: "\u4EBC",
  \u{204e0}: "\uD841\uDCE5",
  \u{20509}: "\u9FB9",
  \u{20541}: "\u518A",
  \u{2054b}: "\u518A",
  \u{2054e}: "\u2EBC",
  \u{20587}: "\u51A5",
  \u{20628}: "\u51E0",
  \u{2090e}: "\u5315",
  \u{20984}: "\u5349",
  \u{209e7}: "\u5365",
  \u{20a4b}: "\u387F",
  \u{20ba0}: "\u53E6",
  \u{20bb7}: "\u5409",
  \u{20df0}: "\u555A",
  \u{2123d}: "\u571F",
  \u{21270}: "\u81F3",
  \u{212ae}: "\u8881",
  \u{212e1}: "\u8881",
  \u{21552}: "\u3404",
  \u{21580}: "\uD851\uDD3F",
  \u{21764}: "\u5A41",
  \u{21940}: "\uD84C\uDFBC",
  \u{219a6}: "\uD850\uDF68",
  \u{21a0e}: "\u53DF",
  \u{21a1d}: "\u53DF",
  \u{21b54}: "\u5C0F",
  \u{21b57}: "\u5C14",
  \u{21b74}: "\uD846\uDF7D",
  \u{21b82}: "\uD846\uDF7D",
  \u{21bc4}: "\uD842\uDC35",
  \u{21c23}: "\u5C38",
  \u{21cff}: "\u37A2",
  \u{21feb}: "\u5DDF",
  \u{21fec}: "\u5DDF",
  \u{2218e}: "\u5E78",
  \u{221c1}: "\u7D72",
  \u{22256}: "\u9E7F",
  \u{223da}: "\uD840\uDCEC",
  \u{2299c}: "\u39B0",
  \u{22fcc}: "\u657B",
  \u{2304b}: "\uD84B\uDF38",
  \u{2309a}: "\u3ABF",
  \u{231aa}: "\uD84C\uDD89",
  \u{23379}: "\u6715",
  \u{23386}: "\uD859\uDF60",
  \u{233b3}: "\u6728",
  \u{233c2}: "\u6740",
  \u{2343d}: "\uD84D\uDCC0",
  \u{2395a}: "\u8D70",
  \u{23960}: "\u7676",
  \u{244f0}: "\u74DC",
  \u{24510}: "\uD851\uDD14",
  \u{2452c}: "\uD851\uDD14",
  \u{24564}: "\u723D",
  \u{2456b}: "\u7592",
  \u{246c9}: "\u821D",
  \u{248e5}: "\u7384",
  \u{248e9}: "\u7389",
  \u{24bba}: "\u7518",
  \u{24c1e}: "\u5351",
  \u{24c83}: "\u7562",
  \u{24d13}: "\u758B",
  \u{24d14}: "\u758B",
  \u{24f32}: "\u767C",
  \u{24f35}: "\u767C",
  \u{250f2}: "\u5177",
  \u{25102}: "\u76F4",
  \u{25109}: "\u770C",
  \u{25220}: "\u777F",
  \u{25ad7}: "\u7AF9",
  \u{25ed4}: "\uD862\uDD1D",
  \u{26270}: "\u7F51",
  \u{262cd}: "\u9EFD",
  \u{2634b}: "\u8288",
  \u{2634c}: "\u7F8A",
  \u{263a7}: "\uD871\uDE78",
  \u{263ab}: "\uD871\uDE78",
  \u{264c6}: "\uD859\uDCC3",
  \u{2652e}: "\u8034",
  \u{26612}: "\u807F",
  \u{267c0}: "\uD859\uDF60",
  \u{268dd}: "\uD85A\uDCDE",
  \u{26934}: "\u81F3",
  \u{26936}: "\u81F4",
  \u{26951}: "\u81FC",
  \u{26954}: "\u7533",
  \u{2699d}: "\uD85A\uDDA1",
  \u{2699e}: "\uD85A\uDDA1",
  \u{269a7}: "\uD85A\uDDA1",
  \u{26a4e}: "\u6715",
  \u{26b07}: "\uD85A\uDF20",
  \u{274da}: "\uD85D\uDCC2",
  \u{278b2}: "\u89D2",
  \u{27c3c}: "\u8C61",
  \u{27e86}: "\u8D70",
  \u{27fb7}: "\u8DB3",
  \u{2840c}: "\u8F9B",
  \u{28668}: "\u9091",
  \u{2892c}: "\uD85B\uDECD",
  \u{2967f}: "\u98DF",
  \u{29acf}: "\uD866\uDEC3",
  \u{29ad6}: "\uD866\uDEC3",
  \u{29ad7}: "\uD866\uDEC3",
  \u{29c32}: "\u4C1C",
  \u{29d4b}: "\u9B5A",
  \u{2a4d1}: "\u9EFD",
  \u{2b739}: "\u5F50",
  \u{2b851}: "\u4E51",
  \u{2ba60}: "\u5C1A",
  \u{2bb60}: "\uD844\uDE5A",
  \u{2bdc4}: "\u8287",
  \u{2bfa6}: "\uD841\uDCE5",
  \u{2c6f3}: "\u81F8",
  \u{2cb88}: "\u9592",
  \u{2cd18}: "\uD866\uDEC3",
  \u{2ce9e}: "\u9F9C",
  \u{2cf08}: "\u7F36",
  \u{2cf09}: "\uD858\uDE22",
  \u{2d0c2}: "\u5184",
  \u{2d118}: "\u5289",
  \u{2d172}: "\u536A",
  \u{2d443}: "\u5938",
  \u{2d448}: "\u3698",
  \u{2d544}: "\u5C0F",
  \u{2d546}: "\uD85F\uDD2A",
  \u{2d592}: "\uD844\uDE5A",
  \u{2d627}: "\u5E36",
  \u{2d7f2}: "\u39B0",
  \u{2d7fc}: "\u6231",
  \u{2d8e2}: "\u6538",
  \u{2d928}: "\u3AC3",
  \u{2d94d}: "\uD843\uDC1E",
  \u{2d96d}: "\u66F7",
  \u{2d99f}: "\u3B05",
  \u{2d9c2}: "\u66B4",
  \u{2de9b}: "\u74E6",
  \u{2de9c}: "\u74E6",
  \u{2e155}: "\u7B97",
  \u{2e2bf}: "\u7FCF",
  \u{2e329}: "\uD859\uDF60",
  \u{2e34c}: "\u81E3",
  \u{2e4d7}: "\u864D",
  \u{2e77e}: "\u8FB0",
  \u{2e815}: "\u9149",
  \u{2e976}: "\u96DA",
  \u{2e9d3}: "\u9769",
  \u{30001}: "\uD840\uDC06",
  \u{30004}: "\uD880\uDC02",
  \u{3005c}: "\u4EA6",
  \u{300e6}: "\u5B80",
  \u{3018a}: "\u5369",
  \u{30ba4}: "\u6715",
  \u{30c9a}: "\u8652",
  \u{31350}: "\u793A",
  \u{31378}: "\u5200",
  \u{31485}: "\u5B50",
  \u{3157b}: "\uD844\uDDD2",
  \u{3193b}: "\uD84E\uDD42",
  \u{31c2d}: "\u753E",
  \u{31f00}: "\u2EBC",
  \u{31f2d}: "\uD871\uDEF8",
  \u{320bb}: "\u8CCF",
  \u{4e04}: "\u4E0A",
  \u{4e05}: "\u4E0B",
  "\uDB81\uDC96": "\u4EA7",
  \u{2bda7}: "\u5DDD",
  "\uDB81\uDC27": "\uD887\uDF00",
  "\uF2AC": "\u4E2A",
  "\uDB81\uDD32": "\u53C0",
  "\uDB81\uDC23": "\u5342",
  "\uDB81\uDC95": "\u826F",
  "\uDB81\uDC74": "\u7680",
  "\uDB81\uDD4A": "\u81FE",
  "\uDB98\uDFD3": "\u4E38",
  "\uDB81\uDC9B": "\uD86B\uDC59",
  "\uDB81\uDC2B": "\u5E7A",
  "\uDB81\uDCB0": "\u6208",
  "\uDB80\uDE6C": "\uDB81\uDCDA",
  "\uDB81\uDCF3": "\uD841\uDEA3",
  "\uDB81\uDCBE": "\u9801",
  "\uDB81\uDC8F": "\u7533",
  "\uDB81\uDC31": "\u3022",
  "\uDB81\uDC28": "\u624D",
  "\uDB98\uDFD4": "\u6215",
  "\uDB81\uDCE0": "\u4E1A",
  "\uDB81\uDCAC": "\uD880\uDC02",
  "\uDB80\uDE9F": "\uDB81\uDC99",
  "\uDB81\uDC15": "\uDB81\uDCE7",
  "\uDB80\uDECB": "\uDB80\uDEE4",
  "\uDB81\uDC4A": "\u6236",
  "\uDB80\uDE7D": "\u864D",
  "\uDB81\uDCDB": "\u3BE5",
  "\uDB81\uDC05": "\u518A",
  "\uDB80\uDE65": "\uD86B\uDC59",
  "\uDB80\uDE63": "\u7676",
  "\uDB80\uDE64": "\uD86B\uDC59",
  "\uDB81\uDC82": "\u5182",
  "\uDB81\uDC10": "\u864D",
  "\uDB81\uDC1C": "\uD840\uDCEC",
  "\uDB80\uDE8D": "\uD840\uDCEC",
  "\uDB90\uDCBE": "\u5F50"
};
// ../../../mcpdict-backend/node_modules/tongwen-dict/dist/s2t-char.json
var s2t_char_default = {
  \u{3447}: "\u3473",
  \u{359e}: "\u558E",
  \u{360e}: "\u361A",
  \u{3918}: "\u396E",
  \u{39cf}: "\u6386",
  \u{39d0}: "\u3A73",
  \u{39df}: "\u64D3",
  \u{3b4e}: "\u68E1",
  \u{3ce0}: "\u6FBE",
  \u{4056}: "\u779C",
  \u{415f}: "\u7A47",
  \u{4337}: "\u7D2C",
  \u{43ac}: "\u43B1",
  \u{43dd}: "\u819E",
  \u{44d6}: "\u85ED",
  \u{464c}: "\u4661",
  \u{4723}: "\u8A22",
  \u{4729}: "\u8B8C",
  \u{478d}: "\u477C",
  \u{497a}: "\u91FE",
  \u{497d}: "\u93FA",
  \u{4982}: "\u4947",
  \u{4983}: "\u942F",
  \u{4985}: "\u9425",
  \u{4986}: "\u9481",
  \u{49b6}: "\u499B",
  \u{49b7}: "\u499F",
  \u{4c9f}: "\u9BA3",
  \u{4ca1}: "\u9C0C",
  \u{4ca2}: "\u9C27",
  \u{4ca3}: "\u4C77",
  \u{4d13}: "\u9CFE",
  \u{4d14}: "\u9D41",
  \u{4d15}: "\u9D37",
  \u{4d16}: "\u9D84",
  \u{4d17}: "\u9DAA",
  \u{4d18}: "\u9DC9",
  \u{4d19}: "\u9E0A",
  \u{4dae}: "\u9F91",
  \u{4e07}: "\u842C",
  \u{4e0e}: "\u8207",
  \u{4e13}: "\u5C08",
  \u{4e1a}: "\u696D",
  \u{4e1b}: "\u53E2",
  \u{4e1c}: "\u6771",
  \u{4e1d}: "\u7D72",
  \u{4e22}: "\u4E1F",
  \u{4e24}: "\u5169",
  \u{4e25}: "\u56B4",
  \u{4e27}: "\u55AA",
  \u{4e2a}: "\u500B",
  \u{4e30}: "\u8C50",
  \u{4e34}: "\u81E8",
  \u{4e3a}: "\u70BA",
  \u{4e3d}: "\u9E97",
  \u{4e3e}: "\u8209",
  \u{4e48}: "\u9EBC",
  \u{4e49}: "\u7FA9",
  \u{4e4c}: "\u70CF",
  \u{4e50}: "\u6A02",
  \u{4e54}: "\u55AC",
  \u{4e60}: "\u7FD2",
  \u{4e61}: "\u9109",
  \u{4e66}: "\u66F8",
  \u{4e70}: "\u8CB7",
  \u{4e71}: "\u4E82",
  \u{4e89}: "\u722D",
  \u{4e8e}: "\u65BC",
  \u{4e8f}: "\u8667",
  \u{4e91}: "\u96F2",
  \u{4e98}: "\u4E99",
  \u{4e9a}: "\u4E9E",
  \u{4ea7}: "\u7522",
  \u{4ea9}: "\u755D",
  \u{4eb2}: "\u89AA",
  \u{4eb5}: "\u893B",
  \u{4ebf}: "\u5104",
  \u{4ec5}: "\u50C5",
  \u{4ec6}: "\u50D5",
  \u{4ece}: "\u5F9E",
  \u{4ed1}: "\u4F96",
  \u{4ed3}: "\u5009",
  \u{4eea}: "\u5100",
  \u{4eec}: "\u5011",
  \u{4ef7}: "\u50F9",
  \u{4f17}: "\u773E",
  \u{4f18}: "\u512A",
  \u{4f1a}: "\u6703",
  \u{4f1b}: "\u50B4",
  \u{4f1e}: "\u5098",
  \u{4f1f}: "\u5049",
  \u{4f20}: "\u50B3",
  \u{4f24}: "\u50B7",
  \u{4f25}: "\u5000",
  \u{4f26}: "\u502B",
  \u{4f27}: "\u5096",
  \u{4f2a}: "\u507D",
  \u{4f2b}: "\u4F47",
  \u{4f32}: "\u4F60",
  \u{4f53}: "\u9AD4",
  \u{4f63}: "\u50AD",
  \u{4f65}: "\u50C9",
  \u{4fa0}: "\u4FE0",
  \u{4fa3}: "\u4FB6",
  \u{4fa5}: "\u50E5",
  \u{4fa6}: "\u5075",
  \u{4fa7}: "\u5074",
  \u{4fa8}: "\u50D1",
  \u{4fa9}: "\u5108",
  \u{4faa}: "\u5115",
  \u{4fac}: "\u5102",
  \u{4fe3}: "\u4FC1",
  \u{4fe6}: "\u5114",
  \u{4fe8}: "\u513C",
  \u{4fe9}: "\u5006",
  \u{4fea}: "\u5137",
  \u{4fed}: "\u5109",
  \u{502e}: "\u88F8",
  \u{503a}: "\u50B5",
  \u{503e}: "\u50BE",
  \u{506c}: "\u50AF",
  \u{507b}: "\u50C2",
  \u{507e}: "\u50E8",
  \u{507f}: "\u511F",
  \u{50a5}: "\u513B",
  \u{50a7}: "\u5110",
  \u{50a8}: "\u5132",
  \u{50a9}: "\u513A",
  \u{513f}: "\u5152",
  \u{5151}: "\u514C",
  \u{5156}: "\u5157",
  \u{515a}: "\u9EE8",
  \u{5170}: "\u862D",
  \u{5173}: "\u95DC",
  \u{5174}: "\u8208",
  \u{5179}: "\u8332",
  \u{517b}: "\u990A",
  \u{517d}: "\u7378",
  \u{5181}: "\u56C5",
  \u{5185}: "\u5167",
  \u{5188}: "\u5CA1",
  \u{518c}: "\u518A",
  \u{5199}: "\u5BEB",
  \u{519b}: "\u8ECD",
  \u{519c}: "\u8FB2",
  \u{51af}: "\u99AE",
  \u{51b2}: "\u6C96",
  \u{51b3}: "\u6C7A",
  \u{51b5}: "\u6CC1",
  \u{51bb}: "\u51CD",
  \u{51c0}: "\u6DE8",
  \u{51c4}: "\u6DD2",
  \u{51c7}: "\u6DDE",
  \u{51c9}: "\u6DBC",
  \u{51cf}: "\u6E1B",
  \u{51d1}: "\u6E4A",
  \u{51db}: "\u51DC",
  \u{51e0}: "\u5E7E",
  \u{51e4}: "\u9CF3",
  \u{51e6}: "\u8655",
  \u{51eb}: "\u9CE7",
  \u{51ed}: "\u6191",
  \u{51ef}: "\u51F1",
  \u{51fb}: "\u64CA",
  \u{51fc}: "\u5E7D",
  \u{51ff}: "\u947F",
  \u{520d}: "\u82BB",
  \u{5212}: "\u5283",
  \u{5218}: "\u5289",
  \u{5219}: "\u5247",
  \u{521a}: "\u525B",
  \u{521b}: "\u5275",
  \u{5220}: "\u522A",
  \u{522b}: "\u5225",
  \u{522c}: "\u5257",
  \u{522d}: "\u5244",
  \u{5239}: "\u524E",
  \u{523d}: "\u528A",
  \u{523f}: "\u528C",
  \u{5240}: "\u5274",
  \u{5242}: "\u5291",
  \u{5250}: "\u526E",
  \u{5251}: "\u528D",
  \u{5265}: "\u525D",
  \u{5267}: "\u5287",
  \u{5273}: "\u5284",
  \u{529d}: "\u52F8",
  \u{529e}: "\u8FA6",
  \u{52a1}: "\u52D9",
  \u{52a2}: "\u52F1",
  \u{52a8}: "\u52D5",
  \u{52b1}: "\u52F5",
  \u{52b2}: "\u52C1",
  \u{52b3}: "\u52DE",
  \u{52bf}: "\u52E2",
  \u{52cb}: "\u52F3",
  \u{52da}: "\u52E9",
  \u{52db}: "\u52F3",
  \u{52e6}: "\u527F",
  \u{5300}: "\u52FB",
  \u{5326}: "\u532D",
  \u{532e}: "\u5331",
  \u{533a}: "\u5340",
  \u{533b}: "\u91AB",
  \u{534e}: "\u83EF",
  \u{534f}: "\u5354",
  \u{5355}: "\u55AE",
  \u{5356}: "\u8CE3",
  \u{5360}: "\u4F54",
  \u{5362}: "\u76E7",
  \u{5364}: "\u9E75",
  \u{5367}: "\u81E5",
  \u{536b}: "\u885B",
  \u{5374}: "\u537B",
  \u{537a}: "\u5DF9",
  \u{5382}: "\u5EE0",
  \u{5385}: "\u5EF3",
  \u{5386}: "\u6B77",
  \u{5389}: "\u53B2",
  \u{538b}: "\u58D3",
  \u{538c}: "\u53AD",
  \u{538d}: "\u5399",
  \u{5395}: "\u5EC1",
  \u{5398}: "\u91D0",
  \u{53a2}: "\u5EC2",
  \u{53a3}: "\u53B4",
  \u{53a6}: "\u5EC8",
  \u{53a8}: "\u5EDA",
  \u{53a9}: "\u5EC4",
  \u{53ae}: "\u5EDD",
  \u{53bf}: "\u7E23",
  \u{53c1}: "\u53C3",
  \u{53c2}: "\u53C3",
  \u{53c6}: "\u9749",
  \u{53c7}: "\u9746",
  \u{53cc}: "\u96D9",
  \u{53d1}: "\u767C",
  \u{53d8}: "\u8B8A",
  \u{53d9}: "\u6558",
  \u{53e0}: "\u758A",
  \u{53f6}: "\u8449",
  \u{53f7}: "\u865F",
  \u{53f9}: "\u5606",
  \u{53fd}: "\u5630",
  \u{5401}: "\u7C72",
  \u{540e}: "\u5F8C",
  \u{5413}: "\u5687",
  \u{5415}: "\u5442",
  \u{5417}: "\u55CE",
  \u{5428}: "\u5678",
  \u{542c}: "\u807D",
  \u{542f}: "\u555F",
  \u{5434}: "\u5433",
  \u{5450}: "\u5436",
  \u{5452}: "\u5638",
  \u{5453}: "\u56C8",
  \u{5455}: "\u5614",
  \u{5456}: "\u56A6",
  \u{5457}: "\u5504",
  \u{5458}: "\u54E1",
  \u{5459}: "\u54BC",
  \u{545b}: "\u55C6",
  \u{545c}: "\u55DA",
  \u{548f}: "\u8A60",
  \u{5499}: "\u56A8",
  \u{549b}: "\u5680",
  \u{549d}: "\u565D",
  \u{54cc}: "\u5471",
  \u{54cd}: "\u97FF",
  \u{54d1}: "\u555E",
  \u{54d2}: "\u5660",
  \u{54d3}: "\u5635",
  \u{54d4}: "\u55F6",
  \u{54d5}: "\u5666",
  \u{54d7}: "\u5629",
  \u{54d9}: "\u5672",
  \u{54dc}: "\u568C",
  \u{54dd}: "\u5665",
  \u{54df}: "\u55B2",
  \u{551b}: "\u561C",
  \u{551d}: "\u55CA",
  \u{5520}: "\u562E",
  \u{5521}: "\u5562",
  \u{5522}: "\u55E9",
  \u{5524}: "\u559A",
  \u{5567}: "\u5616",
  \u{556c}: "\u55C7",
  \u{556d}: "\u56C0",
  \u{556e}: "\u9F67",
  \u{5570}: "\u56C9",
  \u{5578}: "\u562F",
  \u{55b7}: "\u5674",
  \u{55bd}: "\u560D",
  \u{55be}: "\u56B3",
  \u{55eb}: "\u56C1",
  \u{55ec}: "\u5475",
  \u{55f3}: "\u566F",
  \u{5618}: "\u5653",
  \u{5624}: "\u56B6",
  \u{5631}: "\u56D1",
  \u{565c}: "\u5695",
  \u{56a3}: "\u56C2",
  \u{56ae}: "\u5411",
  \u{56e2}: "\u5718",
  \u{56ed}: "\u5712",
  \u{56ef}: "\u570B",
  \u{56f1}: "\u56EA",
  \u{56f4}: "\u570D",
  \u{56f5}: "\u5707",
  \u{56fd}: "\u570B",
  \u{56fe}: "\u5716",
  \u{5706}: "\u5713",
  \u{5723}: "\u8056",
  \u{5739}: "\u58D9",
  \u{573a}: "\u5834",
  \u{5742}: "\u962A",
  \u{574f}: "\u58DE",
  \u{5757}: "\u584A",
  \u{575a}: "\u5805",
  \u{575b}: "\u58C7",
  \u{575c}: "\u58E2",
  \u{575d}: "\u58E9",
  \u{575e}: "\u5862",
  \u{575f}: "\u58B3",
  \u{5760}: "\u589C",
  \u{5784}: "\u58DF",
  \u{5785}: "\u58DF",
  \u{5786}: "\u58DA",
  \u{5792}: "\u58D8",
  \u{57a6}: "\u58BE",
  \u{57a9}: "\u580A",
  \u{57ab}: "\u588A",
  \u{57ad}: "\u57E1",
  \u{57b2}: "\u584F",
  \u{57b4}: "\u5816",
  \u{57d8}: "\u5852",
  \u{57d9}: "\u58CE",
  \u{57da}: "\u581D",
  \u{5811}: "\u5879",
  \u{5815}: "\u58AE",
  \u{5892}: "\u5891",
  \u{5899}: "\u7246",
  \u{58ee}: "\u58EF",
  \u{58f0}: "\u8072",
  \u{58f3}: "\u6BBC",
  \u{58f6}: "\u58FA",
  \u{5904}: "\u8655",
  \u{5907}: "\u5099",
  \u{590d}: "\u5FA9",
  \u{591f}: "\u5920",
  \u{5934}: "\u982D",
  \u{5938}: "\u8A87",
  \u{5939}: "\u593E",
  \u{593a}: "\u596A",
  \u{5941}: "\u5969",
  \u{5942}: "\u5950",
  \u{594b}: "\u596E",
  \u{5956}: "\u734E",
  \u{5965}: "\u5967",
  \u{596c}: "\u734E",
  \u{5986}: "\u599D",
  \u{5987}: "\u5A66",
  \u{5988}: "\u5ABD",
  \u{59a9}: "\u5AF5",
  \u{59aa}: "\u5AD7",
  \u{59ab}: "\u5AAF",
  \u{59d7}: "\u59CD",
  \u{5a04}: "\u5A41",
  \u{5a05}: "\u5A6D",
  \u{5a06}: "\u5B08",
  \u{5a07}: "\u5B0C",
  \u{5a08}: "\u5B4C",
  \u{5a31}: "\u5A1B",
  \u{5a32}: "\u5AA7",
  \u{5a34}: "\u5AFB",
  \u{5a73}: "\u5AFF",
  \u{5a74}: "\u5B30",
  \u{5a75}: "\u5B0B",
  \u{5a76}: "\u5B38",
  \u{5aaa}: "\u5ABC",
  \u{5ad2}: "\u5B21",
  \u{5ad4}: "\u5B2A",
  \u{5af1}: "\u5B19",
  \u{5b37}: "\u5B24",
  \u{5b59}: "\u5B6B",
  \u{5b66}: "\u5B78",
  \u{5b6a}: "\u5B7F",
  \u{5b81}: "\u5BE7",
  \u{5b9d}: "\u5BF6",
  \u{5b9e}: "\u5BE6",
  \u{5ba0}: "\u5BF5",
  \u{5ba1}: "\u5BE9",
  \u{5baa}: "\u61B2",
  \u{5bab}: "\u5BAE",
  \u{5bbd}: "\u5BEC",
  \u{5bbe}: "\u8CD3",
  \u{5bc0}: "\u91C7",
  \u{5bdd}: "\u5BE2",
  \u{5bf9}: "\u5C0D",
  \u{5bfb}: "\u5C0B",
  \u{5bfc}: "\u5C0E",
  \u{5bff}: "\u58FD",
  \u{5c06}: "\u5C07",
  \u{5c14}: "\u723E",
  \u{5c18}: "\u5875",
  \u{5c1c}: "\u560E",
  \u{5c1d}: "\u5617",
  \u{5c27}: "\u582F",
  \u{5c34}: "\u5C37",
  \u{5c38}: "\u5C4D",
  \u{5c3d}: "\u76E1",
  \u{5c42}: "\u5C64",
  \u{5c49}: "\u5C5C",
  \u{5c4a}: "\u5C46",
  \u{5c5e}: "\u5C6C",
  \u{5c61}: "\u5C62",
  \u{5c66}: "\u5C68",
  \u{5c7f}: "\u5DBC",
  \u{5c81}: "\u6B72",
  \u{5c82}: "\u8C48",
  \u{5c96}: "\u5D87",
  \u{5c97}: "\u5D17",
  \u{5c98}: "\u5CF4",
  \u{5c9a}: "\u5D50",
  \u{5c9b}: "\u5CF6",
  \u{5cad}: "\u5DBA",
  \u{5cbd}: "\u5D20",
  \u{5cbf}: "\u5DCB",
  \u{5cc3}: "\u5DA8",
  \u{5cc4}: "\u5DA7",
  \u{5ce1}: "\u5CFD",
  \u{5ce3}: "\u5DA2",
  \u{5ce4}: "\u5DA0",
  \u{5ce5}: "\u5D22",
  \u{5ce6}: "\u5DD2",
  \u{5cef}: "\u5CF0",
  \u{5d02}: "\u5D97",
  \u{5d03}: "\u5D0D",
  \u{5d10}: "\u5D11",
  \u{5d2d}: "\u5D84",
  \u{5d58}: "\u5DB8",
  \u{5d5a}: "\u5D94",
  \u{5d5b}: "\u5D33",
  \u{5d5d}: "\u5D81",
  \u{5dc5}: "\u5DD4",
  \u{5dcc}: "\u5DD6",
  \u{5de9}: "\u978F",
  \u{5def}: "\u5DF0",
  \u{5e01}: "\u5E63",
  \u{5e05}: "\u5E25",
  \u{5e08}: "\u5E2B",
  \u{5e0f}: "\u5E43",
  \u{5e10}: "\u5E33",
  \u{5e18}: "\u7C3E",
  \u{5e1c}: "\u5E5F",
  \u{5e26}: "\u5E36",
  \u{5e27}: "\u5E40",
  \u{5e2e}: "\u5E6B",
  \u{5e31}: "\u5E6C",
  \u{5e3b}: "\u5E58",
  \u{5e3c}: "\u5E57",
  \u{5e42}: "\u51AA",
  \u{5e76}: "\u4E26",
  \u{5e77}: "\u4E26",
  \u{5e7f}: "\u5EE3",
  \u{5e84}: "\u838A",
  \u{5e86}: "\u6176",
  \u{5e90}: "\u5EEC",
  \u{5e91}: "\u5EE1",
  \u{5e93}: "\u5EAB",
  \u{5e94}: "\u61C9",
  \u{5e99}: "\u5EDF",
  \u{5e9e}: "\u9F90",
  \u{5e9f}: "\u5EE2",
  \u{5ebc}: "\u5ECE",
  \u{5eea}: "\u5EE9",
  \u{5f00}: "\u958B",
  \u{5f02}: "\u7570",
  \u{5f03}: "\u68C4",
  \u{5f11}: "\u5F12",
  \u{5f20}: "\u5F35",
  \u{5f25}: "\u5F4C",
  \u{5f2a}: "\u5F33",
  \u{5f2f}: "\u5F4E",
  \u{5f39}: "\u5F48",
  \u{5f3a}: "\u5F37",
  \u{5f52}: "\u6B78",
  \u{5f53}: "\u7576",
  \u{5f54}: "\u5F55",
  \u{5f55}: "\u9304",
  \u{5f5a}: "\u5F59",
  \u{5f66}: "\u5F65",
  \u{5f7b}: "\u5FB9",
  \u{5f84}: "\u5F91",
  \u{5f95}: "\u5FA0",
  \u{5fc6}: "\u61B6",
  \u{5fcf}: "\u61FA",
  \u{5fe7}: "\u6182",
  \u{5ffe}: "\u613E",
  \u{6000}: "\u61F7",
  \u{6001}: "\u614B",
  \u{6002}: "\u616B",
  \u{6003}: "\u61AE",
  \u{6004}: "\u616A",
  \u{6005}: "\u60B5",
  \u{6006}: "\u6134",
  \u{601c}: "\u6190",
  \u{603b}: "\u7E3D",
  \u{603c}: "\u61DF",
  \u{603f}: "\u61CC",
  \u{604b}: "\u6200",
  \u{6052}: "\u6046",
  \u{6073}: "\u61C7",
  \u{6076}: "\u60E1",
  \u{6078}: "\u615F",
  \u{6079}: "\u61E8",
  \u{607a}: "\u6137",
  \u{607b}: "\u60FB",
  \u{607c}: "\u60F1",
  \u{607d}: "\u60F2",
  \u{60a6}: "\u6085",
  \u{60ab}: "\u6128",
  \u{60ac}: "\u61F8",
  \u{60ad}: "\u6173",
  \u{60af}: "\u61AB",
  \u{60ca}: "\u9A5A",
  \u{60e7}: "\u61FC",
  \u{60e8}: "\u6158",
  \u{60e9}: "\u61F2",
  \u{60eb}: "\u618A",
  \u{60ec}: "\u611C",
  \u{60ed}: "\u615A",
  \u{60ee}: "\u619A",
  \u{60ef}: "\u6163",
  \u{6120}: "\u614D",
  \u{6124}: "\u61A4",
  \u{6126}: "\u6192",
  \u{613f}: "\u9858",
  \u{6151}: "\u61FE",
  \u{61d1}: "\u61E3",
  \u{61d2}: "\u61F6",
  \u{61d4}: "\u61CD",
  \u{6206}: "\u6207",
  \u{620b}: "\u6214",
  \u{620f}: "\u6232",
  \u{6217}: "\u6227",
  \u{6218}: "\u6230",
  \u{622c}: "\u6229",
  \u{6237}: "\u6236",
  \u{6251}: "\u64B2",
  \u{6267}: "\u57F7",
  \u{6269}: "\u64F4",
  \u{626a}: "\u636B",
  \u{626b}: "\u6383",
  \u{626c}: "\u63DA",
  \u{6270}: "\u64FE",
  \u{629a}: "\u64AB",
  \u{629b}: "\u62CB",
  \u{629f}: "\u6476",
  \u{62a0}: "\u6473",
  \u{62a1}: "\u6384",
  \u{62a2}: "\u6436",
  \u{62a4}: "\u8B77",
  \u{62a5}: "\u5831",
  \u{62c5}: "\u64D4",
  \u{62df}: "\u64EC",
  \u{62e2}: "\u650F",
  \u{62e3}: "\u63C0",
  \u{62e5}: "\u64C1",
  \u{62e6}: "\u6514",
  \u{62e7}: "\u64F0",
  \u{62e8}: "\u64A5",
  \u{62e9}: "\u64C7",
  \u{6302}: "\u639B",
  \u{631a}: "\u646F",
  \u{631b}: "\u6523",
  \u{631c}: "\u6397",
  \u{631d}: "\u64BE",
  \u{631e}: "\u64BB",
  \u{631f}: "\u633E",
  \u{6320}: "\u6493",
  \u{6321}: "\u64CB",
  \u{6322}: "\u649F",
  \u{6323}: "\u6399",
  \u{6324}: "\u64E0",
  \u{6325}: "\u63EE",
  \u{6326}: "\u648F",
  \u{635c}: "\u641C",
  \u{635e}: "\u6488",
  \u{635f}: "\u640D",
  \u{6361}: "\u64BF",
  \u{6362}: "\u63DB",
  \u{6363}: "\u6417",
  \u{636e}: "\u64DA",
  \u{63b3}: "\u64C4",
  \u{63b4}: "\u6451",
  \u{63b7}: "\u64F2",
  \u{63b8}: "\u64A3",
  \u{63ba}: "\u647B",
  \u{63bc}: "\u645C",
  \u{63fd}: "\u652C",
  \u{63ff}: "\u64B3",
  \u{6400}: "\u6519",
  \u{6401}: "\u64F1",
  \u{6402}: "\u645F",
  \u{6405}: "\u652A",
  \u{643a}: "\u651C",
  \u{6444}: "\u651D",
  \u{6445}: "\u6504",
  \u{6446}: "\u64FA",
  \u{6447}: "\u6416",
  \u{6448}: "\u64EF",
  \u{644a}: "\u6524",
  \u{6484}: "\u6516",
  \u{6491}: "\u6490",
  \u{64b5}: "\u6506",
  \u{64b7}: "\u64F7",
  \u{64b8}: "\u64FC",
  \u{64ba}: "\u651B",
  \u{64c0}: "\u641F",
  \u{64de}: "\u64FB",
  \u{6512}: "\u6522",
  \u{654c}: "\u6575",
  \u{655b}: "\u6582",
  \u{6570}: "\u6578",
  \u{658b}: "\u9F4B",
  \u{6593}: "\u6595",
  \u{65a9}: "\u65AC",
  \u{65ad}: "\u65B7",
  \u{65e0}: "\u7121",
  \u{65e7}: "\u820A",
  \u{65f6}: "\u6642",
  \u{65f7}: "\u66E0",
  \u{65f8}: "\u6698",
  \u{6619}: "\u66C7",
  \u{6635}: "\u66B1",
  \u{663c}: "\u665D",
  \u{663d}: "\u66E8",
  \u{663e}: "\u986F",
  \u{664b}: "\u6649",
  \u{6652}: "\u66EC",
  \u{6653}: "\u66C9",
  \u{6654}: "\u66C4",
  \u{6655}: "\u6688",
  \u{6656}: "\u6689",
  \u{6682}: "\u66AB",
  \u{66a7}: "\u66D6",
  \u{66b8}: "\u77AD",
  \u{672e}: "\u8853",
  \u{672f}: "\u8853",
  \u{673a}: "\u6A5F",
  \u{6740}: "\u6BBA",
  \u{6742}: "\u96DC",
  \u{6743}: "\u6B0A",
  \u{6746}: "\u687F",
  \u{6760}: "\u69D3",
  \u{6761}: "\u689D",
  \u{6765}: "\u4F86",
  \u{6768}: "\u694A",
  \u{6769}: "\u69AA",
  \u{6770}: "\u5091",
  \u{6781}: "\u6975",
  \u{6784}: "\u69CB",
  \u{679e}: "\u6A05",
  \u{67a2}: "\u6A1E",
  \u{67a3}: "\u68D7",
  \u{67a5}: "\u6AEA",
  \u{67a7}: "\u6898",
  \u{67a8}: "\u68D6",
  \u{67aa}: "\u69CD",
  \u{67ab}: "\u6953",
  \u{67ad}: "\u689F",
  \u{67dc}: "\u6AC3",
  \u{67e0}: "\u6AB8",
  \u{67fd}: "\u6A89",
  \u{6800}: "\u6894",
  \u{6805}: "\u67F5",
  \u{6807}: "\u6A19",
  \u{6808}: "\u68E7",
  \u{6809}: "\u6ADB",
  \u{680a}: "\u6AF3",
  \u{680b}: "\u68DF",
  \u{680c}: "\u6AE8",
  \u{680e}: "\u6ADF",
  \u{680f}: "\u6B04",
  \u{6811}: "\u6A39",
  \u{6816}: "\u68F2",
  \u{6837}: "\u6A23",
  \u{683e}: "\u6B12",
  \u{6854}: "\u6A58",
  \u{6860}: "\u690F",
  \u{6861}: "\u6A48",
  \u{6862}: "\u6968",
  \u{6863}: "\u6A94",
  \u{6864}: "\u69BF",
  \u{6865}: "\u6A4B",
  \u{6866}: "\u6A3A",
  \u{6867}: "\u6A9C",
  \u{6868}: "\u69F3",
  \u{6869}: "\u6A01",
  \u{68a6}: "\u5922",
  \u{68c0}: "\u6AA2",
  \u{68c2}: "\u6AFA",
  \u{6901}: "\u69E8",
  \u{691f}: "\u6ADD",
  \u{6920}: "\u69E7",
  \u{6924}: "\u6B0F",
  \u{692d}: "\u6A62",
  \u{697c}: "\u6A13",
  \u{6984}: "\u6B16",
  \u{6987}: "\u6AEC",
  \u{6988}: "\u6ADA",
  \u{6989}: "\u6AF8",
  \u{6998}: "\u77E9",
  \u{69da}: "\u6A9F",
  \u{69db}: "\u6ABB",
  \u{69df}: "\u6AB3",
  \u{69e0}: "\u6AE7",
  \u{69fc}: "\u898F",
  \u{6a2a}: "\u6A6B",
  \u{6a2f}: "\u6AA3",
  \u{6a31}: "\u6AFB",
  \u{6a65}: "\u6AEB",
  \u{6a71}: "\u6AE5",
  \u{6a79}: "\u6AD3",
  \u{6a7c}: "\u6ADE",
  \u{6a90}: "\u7C37",
  \u{6aa9}: "\u6A81",
  \u{6b22}: "\u6B61",
  \u{6b24}: "\u6B5F",
  \u{6b27}: "\u6B50",
  \u{6b4e}: "\u5606",
  \u{6b7c}: "\u6BB2",
  \u{6b81}: "\u6B7F",
  \u{6b87}: "\u6BA4",
  \u{6b8b}: "\u6B98",
  \u{6b92}: "\u6B9E",
  \u{6b93}: "\u6BAE",
  \u{6b9a}: "\u6BAB",
  \u{6ba1}: "\u6BAF",
  \u{6bb4}: "\u6BC6",
  \u{6bc1}: "\u6BC0",
  \u{6bc2}: "\u8F42",
  \u{6bd5}: "\u7562",
  \u{6bd9}: "\u6583",
  \u{6be1}: "\u6C08",
  \u{6bf5}: "\u6BFF",
  \u{6c07}: "\u6C0C",
  \u{6c14}: "\u6C23",
  \u{6c22}: "\u6C2B",
  \u{6c29}: "\u6C2C",
  \u{6c32}: "\u6C33",
  \u{6c3d}: "\u6C46",
  \u{6c47}: "\u532F",
  \u{6c49}: "\u6F22",
  \u{6c64}: "\u6E6F",
  \u{6c79}: "\u6D36",
  \u{6c9f}: "\u6E9D",
  \u{6ca1}: "\u6C92",
  \u{6ca3}: "\u7043",
  \u{6ca4}: "\u6F1A",
  \u{6ca5}: "\u701D",
  \u{6ca6}: "\u6DEA",
  \u{6ca7}: "\u6EC4",
  \u{6ca8}: "\u6E22",
  \u{6ca9}: "\u6E88",
  \u{6caa}: "\u6EEC",
  \u{6cb2}: "\u6CB1",
  \u{6cc4}: "\u6D29",
  \u{6cde}: "\u6FD8",
  \u{6cea}: "\u6DDA",
  \u{6cf6}: "\u6FA9",
  \u{6cf7}: "\u7027",
  \u{6cf8}: "\u7018",
  \u{6cfa}: "\u6FFC",
  \u{6cfb}: "\u7009",
  \u{6cfc}: "\u6F51",
  \u{6cfd}: "\u6FA4",
  \u{6cfe}: "\u6D87",
  \u{6d01}: "\u6F54",
  \u{6d12}: "\u7051",
  \u{6d3c}: "\u7AAA",
  \u{6d43}: "\u6D79",
  \u{6d45}: "\u6DFA",
  \u{6d46}: "\u6F3F",
  \u{6d47}: "\u6F86",
  \u{6d48}: "\u6E5E",
  \u{6d49}: "\u6EAE",
  \u{6d4a}: "\u6FC1",
  \u{6d4b}: "\u6E2C",
  \u{6d4d}: "\u6FAE",
  \u{6d4e}: "\u6FDF",
  \u{6d4f}: "\u700F",
  \u{6d50}: "\u6EFB",
  \u{6d51}: "\u6E3E",
  \u{6d52}: "\u6EF8",
  \u{6d53}: "\u6FC3",
  \u{6d54}: "\u6F6F",
  \u{6d55}: "\u6FDC",
  \u{6d5c}: "\u6FF1",
  \u{6d8c}: "\u6E67",
  \u{6d9b}: "\u6FE4",
  \u{6d9d}: "\u6F87",
  \u{6d9e}: "\u6DF6",
  \u{6d9f}: "\u6F23",
  \u{6da0}: "\u6F7F",
  \u{6da1}: "\u6E26",
  \u{6da2}: "\u6EB3",
  \u{6da3}: "\u6E19",
  \u{6da4}: "\u6ECC",
  \u{6da6}: "\u6F64",
  \u{6da7}: "\u6F97",
  \u{6da8}: "\u6F32",
  \u{6da9}: "\u6F80",
  \u{6e0a}: "\u6DF5",
  \u{6e0c}: "\u6DE5",
  \u{6e0d}: "\u6F2C",
  \u{6e0e}: "\u7006",
  \u{6e10}: "\u6F38",
  \u{6e11}: "\u6FA0",
  \u{6e14}: "\u6F01",
  \u{6e16}: "\u700B",
  \u{6e17}: "\u6EF2",
  \u{6e29}: "\u6EAB",
  \u{6e7e}: "\u7063",
  \u{6e7f}: "\u6FD5",
  \u{6e83}: "\u6F70",
  \u{6e85}: "\u6FFA",
  \u{6e86}: "\u6F35",
  \u{6e87}: "\u6F0A",
  \u{6ebc}: "\u6FD5",
  \u{6ed7}: "\u6F77",
  \u{6eda}: "\u6EFE",
  \u{6ede}: "\u6EEF",
  \u{6edf}: "\u7069",
  \u{6ee0}: "\u7044",
  \u{6ee1}: "\u6EFF",
  \u{6ee2}: "\u7005",
  \u{6ee4}: "\u6FFE",
  \u{6ee5}: "\u6FEB",
  \u{6ee6}: "\u7064",
  \u{6ee8}: "\u6FF1",
  \u{6ee9}: "\u7058",
  \u{6eea}: "\u6FA6",
  \u{6f46}: "\u7020",
  \u{6f47}: "\u701F",
  \u{6f4b}: "\u7032",
  \u{6f4d}: "\u6FF0",
  \u{6f5c}: "\u6F5B",
  \u{6f74}: "\u7026",
  \u{6f9c}: "\u703E",
  \u{6fd1}: "\u7028",
  \u{6fd2}: "\u7015",
  \u{704f}: "\u705D",
  \u{706d}: "\u6EC5",
  \u{706f}: "\u71C8",
  \u{7075}: "\u9748",
  \u{707e}: "\u707D",
  \u{707f}: "\u71E6",
  \u{7080}: "\u716C",
  \u{7089}: "\u7210",
  \u{7096}: "\u71C9",
  \u{709c}: "\u7152",
  \u{709d}: "\u7197",
  \u{70a4}: "\u7167",
  \u{70b9}: "\u9EDE",
  \u{70bc}: "\u7149",
  \u{70bd}: "\u71BE",
  \u{70c1}: "\u720D",
  \u{70c2}: "\u721B",
  \u{70c3}: "\u70F4",
  \u{70db}: "\u71ED",
  \u{70df}: "\u7159",
  \u{70e6}: "\u7169",
  \u{70e7}: "\u71D2",
  \u{70e8}: "\u71C1",
  \u{70e9}: "\u71F4",
  \u{70eb}: "\u71D9",
  \u{70ec}: "\u71FC",
  \u{70ed}: "\u71B1",
  \u{7115}: "\u7165",
  \u{7116}: "\u71DC",
  \u{7118}: "\u71FE",
  \u{7145}: "\u935B",
  \u{7231}: "\u611B",
  \u{7232}: "\u70BA",
  \u{7237}: "\u723A",
  \u{7240}: "\u5E8A",
  \u{724d}: "\u7258",
  \u{7266}: "\u729B",
  \u{7275}: "\u727D",
  \u{727a}: "\u72A7",
  \u{728a}: "\u72A2",
  \u{72b6}: "\u72C0",
  \u{72b7}: "\u7377",
  \u{72b8}: "\u7341",
  \u{72b9}: "\u7336",
  \u{72c8}: "\u72FD",
  \u{72dd}: "\u736E",
  \u{72de}: "\u7370",
  \u{72ec}: "\u7368",
  \u{72ed}: "\u72F9",
  \u{72ee}: "\u7345",
  \u{72ef}: "\u736A",
  \u{72f0}: "\u7319",
  \u{72f1}: "\u7344",
  \u{72f2}: "\u733B",
  \u{7303}: "\u736B",
  \u{730e}: "\u7375",
  \u{7315}: "\u737C",
  \u{7321}: "\u7380",
  \u{732a}: "\u8C6C",
  \u{732b}: "\u8C93",
  \u{732c}: "\u875F",
  \u{732e}: "\u737B",
  \u{7343}: "\u5446",
  \u{736d}: "\u737A",
  \u{7391}: "\u74A3",
  \u{739b}: "\u746A",
  \u{73ae}: "\u744B",
  \u{73af}: "\u74B0",
  \u{73b0}: "\u73FE",
  \u{73b1}: "\u7472",
  \u{73ba}: "\u74BD",
  \u{73c9}: "\u739F",
  \u{73cf}: "\u73A8",
  \u{73d0}: "\u743A",
  \u{73d1}: "\u74CF",
  \u{73f2}: "\u743F",
  \u{740e}: "\u74A1",
  \u{740f}: "\u7489",
  \u{7410}: "\u7463",
  \u{742f}: "\u7BA1",
  \u{743c}: "\u74CA",
  \u{7476}: "\u7464",
  \u{7477}: "\u74A6",
  \u{748e}: "\u74D4",
  \u{74d2}: "\u74DA",
  \u{74ee}: "\u7515",
  \u{74ef}: "\u750C",
  \u{7523}: "\u7522",
  \u{7535}: "\u96FB",
  \u{753b}: "\u756B",
  \u{7545}: "\u66A2",
  \u{7572}: "\u756C",
  \u{7574}: "\u7587",
  \u{7596}: "\u7664",
  \u{7597}: "\u7642",
  \u{759f}: "\u7627",
  \u{75a0}: "\u7658",
  \u{75a1}: "\u760D",
  \u{75ac}: "\u7667",
  \u{75ae}: "\u7621",
  \u{75af}: "\u760B",
  \u{75b1}: "\u76B0",
  \u{75b4}: "\u75FE",
  \u{75c8}: "\u7670",
  \u{75c9}: "\u75D9",
  \u{75d2}: "\u7662",
  \u{75d6}: "\u7602",
  \u{75e8}: "\u7646",
  \u{75ea}: "\u7613",
  \u{75eb}: "\u7647",
  \u{75f9}: "\u75FA",
  \u{7605}: "\u7649",
  \u{7617}: "\u761E",
  \u{7618}: "\u763B",
  \u{762a}: "\u765F",
  \u{762b}: "\u7671",
  \u{763e}: "\u766E",
  \u{763f}: "\u766D",
  \u{765e}: "\u7669",
  \u{7661}: "\u75F4",
  \u{7663}: "\u766C",
  \u{766b}: "\u7672",
  \u{7691}: "\u769A",
  \u{76b0}: "\u75B1",
  \u{76b1}: "\u76BA",
  \u{76b2}: "\u76B8",
  \u{76cf}: "\u76DE",
  \u{76d0}: "\u9E7D",
  \u{76d1}: "\u76E3",
  \u{76d6}: "\u84CB",
  \u{76d7}: "\u76DC",
  \u{76d8}: "\u76E4",
  \u{770d}: "\u7798",
  \u{770e}: "\u8996",
  \u{7726}: "\u7725",
  \u{772c}: "\u77D3",
  \u{7740}: "\u8457",
  \u{7741}: "\u775C",
  \u{7750}: "\u775E",
  \u{7751}: "\u77BC",
  \u{7792}: "\u779E",
  \u{77a9}: "\u77DA",
  \u{77eb}: "\u77EF",
  \u{77f6}: "\u78EF",
  \u{77fe}: "\u792C",
  \u{77ff}: "\u7926",
  \u{7800}: "\u78AD",
  \u{7801}: "\u78BC",
  \u{7816}: "\u78DA",
  \u{7817}: "\u7868",
  \u{781a}: "\u786F",
  \u{781c}: "\u78B8",
  \u{783a}: "\u792A",
  \u{783b}: "\u7931",
  \u{783e}: "\u792B",
  \u{7840}: "\u790E",
  \u{7855}: "\u78A9",
  \u{7856}: "\u7864",
  \u{7857}: "\u78FD",
  \u{7859}: "\u78D1",
  \u{785a}: "\u7904",
  \u{786e}: "\u78BA",
  \u{7877}: "\u9E7C",
  \u{788d}: "\u7919",
  \u{789b}: "\u78E7",
  \u{789c}: "\u78E3",
  \u{78b1}: "\u9E7C",
  \u{7921}: "\u7934",
  \u{793c}: "\u79AE",
  \u{794e}: "\u7995",
  \u{796f}: "\u798E",
  \u{7977}: "\u79B1",
  \u{7978}: "\u798D",
  \u{7980}: "\u7A1F",
  \u{7984}: "\u797F",
  \u{7985}: "\u79AA",
  \u{79b0}: "\u7962",
  \u{79bb}: "\u96E2",
  \u{79c3}: "\u79BF",
  \u{79c6}: "\u7A08",
  \u{79cd}: "\u7A2E",
  \u{79ef}: "\u7A4D",
  \u{79f0}: "\u7A31",
  \u{79fd}: "\u7A62",
  \u{7a0e}: "\u7A05",
  \u{7a23}: "\u7A4C",
  \u{7a2d}: "\u79F8",
  \u{7a33}: "\u7A69",
  \u{7a51}: "\u7A61",
  \u{7a77}: "\u7AAE",
  \u{7a83}: "\u7ACA",
  \u{7a8d}: "\u7AC5",
  \u{7a8e}: "\u7AB5",
  \u{7a91}: "\u7AAF",
  \u{7a9c}: "\u7AC4",
  \u{7a9d}: "\u7AA9",
  \u{7aa5}: "\u7ABA",
  \u{7aa6}: "\u7AC7",
  \u{7aad}: "\u7AB6",
  \u{7ad6}: "\u8C4E",
  \u{7ade}: "\u7AF6",
  \u{7b03}: "\u7BE4",
  \u{7b0b}: "\u7B4D",
  \u{7b14}: "\u7B46",
  \u{7b15}: "\u7B67",
  \u{7b3a}: "\u7B8B",
  \u{7b3c}: "\u7C60",
  \u{7b3e}: "\u7C69",
  \u{7b51}: "\u7BC9",
  \u{7b5a}: "\u7BF3",
  \u{7b5b}: "\u7BE9",
  \u{7b5d}: "\u7B8F",
  \u{7b79}: "\u7C4C",
  \u{7b7e}: "\u7C3D",
  \u{7b80}: "\u7C21",
  \u{7b93}: "\u7C59",
  \u{7ba6}: "\u7C00",
  \u{7ba7}: "\u7BCB",
  \u{7ba8}: "\u7C5C",
  \u{7ba9}: "\u7C6E",
  \u{7baa}: "\u7C1E",
  \u{7bab}: "\u7C2B",
  \u{7bd1}: "\u7C23",
  \u{7bd3}: "\u7C0D",
  \u{7bee}: "\u7C43",
  \u{7bf1}: "\u7C6C",
  \u{7c16}: "\u7C6A",
  \u{7c41}: "\u7C5F",
  \u{7c74}: "\u7CF4",
  \u{7c7b}: "\u985E",
  \u{7c7c}: "\u79C8",
  \u{7c9c}: "\u7CF6",
  \u{7c9d}: "\u7CF2",
  \u{7ca4}: "\u7CB5",
  \u{7caa}: "\u7CDE",
  \u{7cae}: "\u7CE7",
  \u{7cc1}: "\u7CDD",
  \u{7cc7}: "\u9931",
  \u{7ccd}: "\u9908",
  \u{7d25}: "\u7D2E",
  \u{7d27}: "\u7DCA",
  \u{7d77}: "\u7E36",
  \u{7dab}: "\u7DDA",
  \u{7ea0}: "\u7CFE",
  \u{7ea1}: "\u7D06",
  \u{7ea2}: "\u7D05",
  \u{7ea3}: "\u7D02",
  \u{7ea4}: "\u7E96",
  \u{7ea5}: "\u7D07",
  \u{7ea6}: "\u7D04",
  \u{7ea7}: "\u7D1A",
  \u{7ea8}: "\u7D08",
  \u{7ea9}: "\u7E8A",
  \u{7eaa}: "\u7D00",
  \u{7eab}: "\u7D09",
  \u{7eac}: "\u7DEF",
  \u{7ead}: "\u7D1C",
  \u{7eae}: "\u7D18",
  \u{7eaf}: "\u7D14",
  \u{7eb0}: "\u7D15",
  \u{7eb1}: "\u7D17",
  \u{7eb2}: "\u7DB1",
  \u{7eb3}: "\u7D0D",
  \u{7eb4}: "\u7D1D",
  \u{7eb5}: "\u7E31",
  \u{7eb6}: "\u7DB8",
  \u{7eb7}: "\u7D1B",
  \u{7eb8}: "\u7D19",
  \u{7eb9}: "\u7D0B",
  \u{7eba}: "\u7D21",
  \u{7ebc}: "\u7D16",
  \u{7ebd}: "\u7D10",
  \u{7ebe}: "\u7D13",
  \u{7ebf}: "\u7DDA",
  \u{7ec0}: "\u7D3A",
  \u{7ec1}: "\u7D32",
  \u{7ec2}: "\u7D31",
  \u{7ec3}: "\u7DF4",
  \u{7ec4}: "\u7D44",
  \u{7ec5}: "\u7D33",
  \u{7ec6}: "\u7D30",
  \u{7ec7}: "\u7E54",
  \u{7ec8}: "\u7D42",
  \u{7ec9}: "\u7E10",
  \u{7eca}: "\u7D46",
  \u{7ecb}: "\u7D3C",
  \u{7ecc}: "\u7D40",
  \u{7ecd}: "\u7D39",
  \u{7ece}: "\u7E79",
  \u{7ecf}: "\u7D93",
  \u{7ed0}: "\u7D3F",
  \u{7ed1}: "\u7D81",
  \u{7ed2}: "\u7D68",
  \u{7ed3}: "\u7D50",
  \u{7ed4}: "\u7D5D",
  \u{7ed5}: "\u7E5E",
  \u{7ed6}: "\u7D70",
  \u{7ed7}: "\u7D4E",
  \u{7ed8}: "\u7E6A",
  \u{7ed9}: "\u7D66",
  \u{7eda}: "\u7D62",
  \u{7edb}: "\u7D73",
  \u{7edc}: "\u7D61",
  \u{7edd}: "\u7D55",
  \u{7ede}: "\u7D5E",
  \u{7edf}: "\u7D71",
  \u{7ee0}: "\u7D86",
  \u{7ee1}: "\u7D83",
  \u{7ee2}: "\u7D79",
  \u{7ee3}: "\u7E61",
  \u{7ee5}: "\u7D8F",
  \u{7ee6}: "\u7D5B",
  \u{7ee7}: "\u7E7C",
  \u{7ee8}: "\u7D88",
  \u{7ee9}: "\u7E3E",
  \u{7eea}: "\u7DD2",
  \u{7eeb}: "\u7DBE",
  \u{7eed}: "\u7E8C",
  \u{7eee}: "\u7DBA",
  \u{7eef}: "\u7DCB",
  \u{7ef0}: "\u7DBD",
  \u{7ef1}: "\u7DD4",
  \u{7ef2}: "\u7DC4",
  \u{7ef3}: "\u7E69",
  \u{7ef4}: "\u7DAD",
  \u{7ef5}: "\u7DBF",
  \u{7ef6}: "\u7DAC",
  \u{7ef7}: "\u7E43",
  \u{7ef8}: "\u7DA2",
  \u{7efa}: "\u7DB9",
  \u{7efb}: "\u7DA3",
  \u{7efc}: "\u7D9C",
  \u{7efd}: "\u7DBB",
  \u{7efe}: "\u7DB0",
  \u{7eff}: "\u7DA0",
  \u{7f00}: "\u7DB4",
  \u{7f01}: "\u7DC7",
  \u{7f02}: "\u7DD9",
  \u{7f03}: "\u7DD7",
  \u{7f04}: "\u7DD8",
  \u{7f05}: "\u7DEC",
  \u{7f06}: "\u7E9C",
  \u{7f07}: "\u7DF9",
  \u{7f08}: "\u7DF2",
  \u{7f09}: "\u7DDD",
  \u{7f0a}: "\u7E15",
  \u{7f0b}: "\u7E62",
  \u{7f0c}: "\u7DE6",
  \u{7f0d}: "\u7D9E",
  \u{7f0e}: "\u7DDE",
  \u{7f0f}: "\u7DF6",
  \u{7f11}: "\u7DF1",
  \u{7f12}: "\u7E0B",
  \u{7f13}: "\u7DE9",
  \u{7f14}: "\u7DE0",
  \u{7f15}: "\u7E37",
  \u{7f16}: "\u7DE8",
  \u{7f17}: "\u7DE1",
  \u{7f18}: "\u7DE3",
  \u{7f19}: "\u7E09",
  \u{7f1a}: "\u7E1B",
  \u{7f1b}: "\u7E1F",
  \u{7f1c}: "\u7E1D",
  \u{7f1d}: "\u7E2B",
  \u{7f1e}: "\u7E17",
  \u{7f1f}: "\u7E1E",
  \u{7f20}: "\u7E8F",
  \u{7f21}: "\u7E2D",
  \u{7f22}: "\u7E0A",
  \u{7f23}: "\u7E11",
  \u{7f24}: "\u7E7D",
  \u{7f25}: "\u7E39",
  \u{7f26}: "\u7E35",
  \u{7f27}: "\u7E32",
  \u{7f28}: "\u7E93",
  \u{7f29}: "\u7E2E",
  \u{7f2a}: "\u7E46",
  \u{7f2b}: "\u7E45",
  \u{7f2c}: "\u7E88",
  \u{7f2d}: "\u7E5A",
  \u{7f2e}: "\u7E55",
  \u{7f2f}: "\u7E52",
  \u{7f30}: "\u97C1",
  \u{7f31}: "\u7E7E",
  \u{7f32}: "\u7E70",
  \u{7f33}: "\u7E6F",
  \u{7f34}: "\u7E73",
  \u{7f35}: "\u7E98",
  \u{7f42}: "\u7F4C",
  \u{7f4e}: "\u7F48",
  \u{7f51}: "\u7DB2",
  \u{7f57}: "\u7F85",
  \u{7f5a}: "\u7F70",
  \u{7f62}: "\u7F77",
  \u{7f74}: "\u7F86",
  \u{7f81}: "\u7F88",
  \u{7f9f}: "\u7FA5",
  \u{7fa1}: "\u7FA8",
  \u{7fd8}: "\u7FF9",
  \u{7fda}: "\u7FEC",
  \u{8022}: "\u802E",
  \u{8027}: "\u802C",
  \u{8038}: "\u8073",
  \u{803b}: "\u6065",
  \u{8042}: "\u8076",
  \u{804b}: "\u807E",
  \u{804c}: "\u8077",
  \u{804d}: "\u8079",
  \u{8054}: "\u806F",
  \u{8069}: "\u8075",
  \u{806a}: "\u8070",
  \u{8080}: "\u807F",
  \u{8083}: "\u8085",
  \u{80a0}: "\u8178",
  \u{80a4}: "\u819A",
  \u{80ae}: "\u9AAF",
  \u{80be}: "\u814E",
  \u{80bf}: "\u816B",
  \u{80c0}: "\u8139",
  \u{80c1}: "\u8105",
  \u{80c6}: "\u81BD",
  \u{80dc}: "\u52DD",
  \u{80e7}: "\u6727",
  \u{80e8}: "\u8156",
  \u{80ea}: "\u81DA",
  \u{80eb}: "\u811B",
  \u{80f6}: "\u81A0",
  \u{8109}: "\u8108",
  \u{810d}: "\u81BE",
  \u{810f}: "\u9AD2",
  \u{8110}: "\u81CD",
  \u{8111}: "\u8166",
  \u{8113}: "\u81BF",
  \u{8114}: "\u81E0",
  \u{811a}: "\u8173",
  \u{8123}: "\u5507",
  \u{8129}: "\u4FEE",
  \u{8131}: "\u812B",
  \u{8136}: "\u8161",
  \u{8138}: "\u81C9",
  \u{814a}: "\u81D8",
  \u{814c}: "\u9183",
  \u{8158}: "\u8195",
  \u{816d}: "\u984E",
  \u{817b}: "\u81A9",
  \u{817c}: "\u9766",
  \u{817d}: "\u8183",
  \u{817e}: "\u9A30",
  \u{8191}: "\u81CF",
  \u{81bb}: "\u7FB6",
  \u{81dc}: "\u81E2",
  \u{8206}: "\u8F3F",
  \u{8223}: "\u8264",
  \u{8230}: "\u8266",
  \u{8231}: "\u8259",
  \u{823b}: "\u826B",
  \u{8270}: "\u8271",
  \u{8273}: "\u8C54",
  \u{827a}: "\u85DD",
  \u{8282}: "\u7BC0",
  \u{8288}: "\u7F8B",
  \u{8297}: "\u858C",
  \u{829c}: "\u856A",
  \u{82a6}: "\u8606",
  \u{82c1}: "\u84EF",
  \u{82c7}: "\u8466",
  \u{82c8}: "\u85F6",
  \u{82cb}: "\u83A7",
  \u{82cc}: "\u8407",
  \u{82cd}: "\u84BC",
  \u{82ce}: "\u82E7",
  \u{82cf}: "\u8607",
  \u{82f9}: "\u860B",
  \u{830e}: "\u8396",
  \u{830f}: "\u8622",
  \u{8311}: "\u8526",
  \u{8314}: "\u584B",
  \u{8315}: "\u7162",
  \u{8327}: "\u7E6D",
  \u{8346}: "\u834A",
  \u{8350}: "\u85A6",
  \u{835a}: "\u83A2",
  \u{835b}: "\u8558",
  \u{835c}: "\u84FD",
  \u{835e}: "\u854E",
  \u{835f}: "\u8588",
  \u{8360}: "\u85BA",
  \u{8361}: "\u8569",
  \u{8363}: "\u69AE",
  \u{8364}: "\u8477",
  \u{8365}: "\u6ECE",
  \u{8366}: "\u7296",
  \u{8367}: "\u7192",
  \u{8368}: "\u8541",
  \u{8369}: "\u85CE",
  \u{836a}: "\u84C0",
  \u{836b}: "\u852D",
  \u{836c}: "\u8552",
  \u{836d}: "\u8452",
  \u{836e}: "\u8464",
  \u{836f}: "\u85E5",
  \u{8385}: "\u849E",
  \u{83b1}: "\u840A",
  \u{83b2}: "\u84EE",
  \u{83b3}: "\u8494",
  \u{83b4}: "\u8435",
  \u{83b6}: "\u859F",
  \u{83b7}: "\u7372",
  \u{83b8}: "\u8555",
  \u{83b9}: "\u7469",
  \u{83ba}: "\u9DAF",
  \u{83bc}: "\u84F4",
  \u{841a}: "\u8600",
  \u{841d}: "\u863F",
  \u{8424}: "\u87A2",
  \u{8425}: "\u71DF",
  \u{8426}: "\u7E08",
  \u{8427}: "\u856D",
  \u{8428}: "\u85A9",
  \u{8457}: "\u8457",
  \u{846f}: "\u85E5",
  \u{8471}: "\u8525",
  \u{8487}: "\u8546",
  \u{8489}: "\u8562",
  \u{848b}: "\u8523",
  \u{848c}: "\u851E",
  \u{84dd}: "\u85CD",
  \u{84df}: "\u858A",
  \u{84e0}: "\u863A",
  \u{84e3}: "\u8577",
  \u{84e5}: "\u93A3",
  \u{84e6}: "\u9A40",
  \u{8534}: "\u9EBB",
  \u{8537}: "\u8594",
  \u{8539}: "\u861E",
  \u{853a}: "\u85FA",
  \u{853c}: "\u85F9",
  \u{8572}: "\u8604",
  \u{8574}: "\u860A",
  \u{85ae}: "\u85EA",
  \u{85d3}: "\u861A",
  \u{8616}: "\u8617",
  \u{864f}: "\u865C",
  \u{8651}: "\u616E",
  \u{865a}: "\u865B",
  \u{866b}: "\u87F2",
  \u{866c}: "\u866F",
  \u{866e}: "\u87E3",
  \u{8671}: "\u8768",
  \u{867d}: "\u96D6",
  \u{867e}: "\u8766",
  \u{867f}: "\u8806",
  \u{8680}: "\u8755",
  \u{8681}: "\u87FB",
  \u{8682}: "\u879E",
  \u{8695}: "\u8836",
  \u{86ac}: "\u8706",
  \u{86ca}: "\u8831",
  \u{86ce}: "\u8823",
  \u{86cf}: "\u87F6",
  \u{86ee}: "\u883B",
  \u{86f0}: "\u87C4",
  \u{86f1}: "\u86FA",
  \u{86f2}: "\u87EF",
  \u{86f3}: "\u8784",
  \u{86f4}: "\u8810",
  \u{8715}: "\u86FB",
  \u{8717}: "\u8778",
  \u{8721}: "\u881F",
  \u{8747}: "\u8805",
  \u{8748}: "\u87C8",
  \u{8749}: "\u87EC",
  \u{874e}: "\u880D",
  \u{8770}: "\u867A",
  \u{877c}: "\u87BB",
  \u{877e}: "\u8811",
  \u{87a8}: "\u87CE",
  \u{87cf}: "\u8828",
  \u{87ee}: "\u87FA",
  \u{8845}: "\u91C1",
  \u{8846}: "\u773E",
  \u{8854}: "\u929C",
  \u{8865}: "\u88DC",
  \u{886c}: "\u896F",
  \u{886e}: "\u889E",
  \u{8884}: "\u8956",
  \u{8885}: "\u88CA",
  \u{889c}: "\u896A",
  \u{88ad}: "\u8972",
  \u{88c5}: "\u88DD",
  \u{88c6}: "\u8960",
  \u{88cf}: "\u88E1",
  \u{88e2}: "\u8933",
  \u{88e3}: "\u895D",
  \u{88e4}: "\u8932",
  \u{88e5}: "\u8949",
  \u{891b}: "\u8938",
  \u{8934}: "\u8964",
  \u{89c1}: "\u898B",
  \u{89c2}: "\u89C0",
  \u{89c3}: "\u898E",
  \u{89c4}: "\u898F",
  \u{89c5}: "\u8993",
  \u{89c6}: "\u8996",
  \u{89c7}: "\u8998",
  \u{89c8}: "\u89BD",
  \u{89c9}: "\u89BA",
  \u{89ca}: "\u89AC",
  \u{89cb}: "\u89A1",
  \u{89cc}: "\u89BF",
  \u{89ce}: "\u89A6",
  \u{89cf}: "\u89AF",
  \u{89d0}: "\u89B2",
  \u{89d1}: "\u89B7",
  \u{89de}: "\u89F4",
  \u{89e6}: "\u89F8",
  \u{89ef}: "\u89F6",
  \u{8a3c}: "\u8B49",
  \u{8a89}: "\u8B7D",
  \u{8a8a}: "\u8B04",
  \u{8ba1}: "\u8A08",
  \u{8ba2}: "\u8A02",
  \u{8ba3}: "\u8A03",
  \u{8ba4}: "\u8A8D",
  \u{8ba5}: "\u8B4F",
  \u{8ba6}: "\u8A10",
  \u{8ba7}: "\u8A0C",
  \u{8ba8}: "\u8A0E",
  \u{8ba9}: "\u8B93",
  \u{8baa}: "\u8A15",
  \u{8bab}: "\u8A16",
  \u{8bad}: "\u8A13",
  \u{8bae}: "\u8B70",
  \u{8baf}: "\u8A0A",
  \u{8bb0}: "\u8A18",
  \u{8bb2}: "\u8B1B",
  \u{8bb3}: "\u8AF1",
  \u{8bb4}: "\u8B33",
  \u{8bb5}: "\u8A4E",
  \u{8bb6}: "\u8A1D",
  \u{8bb7}: "\u8A25",
  \u{8bb8}: "\u8A31",
  \u{8bb9}: "\u8A1B",
  \u{8bba}: "\u8AD6",
  \u{8bbb}: "\u8A29",
  \u{8bbc}: "\u8A1F",
  \u{8bbd}: "\u8AF7",
  \u{8bbe}: "\u8A2D",
  \u{8bbf}: "\u8A2A",
  \u{8bc0}: "\u8A23",
  \u{8bc1}: "\u8B49",
  \u{8bc2}: "\u8A41",
  \u{8bc3}: "\u8A36",
  \u{8bc4}: "\u8A55",
  \u{8bc5}: "\u8A5B",
  \u{8bc6}: "\u8B58",
  \u{8bc7}: "\u8A57",
  \u{8bc8}: "\u8A50",
  \u{8bc9}: "\u8A34",
  \u{8bca}: "\u8A3A",
  \u{8bcb}: "\u8A46",
  \u{8bcc}: "\u8B05",
  \u{8bcd}: "\u8A5E",
  \u{8bce}: "\u8A58",
  \u{8bcf}: "\u8A54",
  \u{8bd1}: "\u8B6F",
  \u{8bd2}: "\u8A52",
  \u{8bd3}: "\u8A86",
  \u{8bd4}: "\u8A84",
  \u{8bd5}: "\u8A66",
  \u{8bd6}: "\u8A7F",
  \u{8bd7}: "\u8A69",
  \u{8bd8}: "\u8A70",
  \u{8bd9}: "\u8A7C",
  \u{8bda}: "\u8AA0",
  \u{8bdb}: "\u8A85",
  \u{8bdc}: "\u8A75",
  \u{8bdd}: "\u8A71",
  \u{8bde}: "\u8A95",
  \u{8bdf}: "\u8A6C",
  \u{8be0}: "\u8A6E",
  \u{8be1}: "\u8A6D",
  \u{8be2}: "\u8A62",
  \u{8be3}: "\u8A63",
  \u{8be4}: "\u8ACD",
  \u{8be5}: "\u8A72",
  \u{8be6}: "\u8A73",
  \u{8be7}: "\u8A6B",
  \u{8be8}: "\u8AE2",
  \u{8be9}: "\u8A61",
  \u{8beb}: "\u8AA1",
  \u{8bec}: "\u8AA3",
  \u{8bed}: "\u8A9E",
  \u{8bee}: "\u8A9A",
  \u{8bef}: "\u8AA4",
  \u{8bf0}: "\u8AA5",
  \u{8bf1}: "\u8A98",
  \u{8bf2}: "\u8AA8",
  \u{8bf3}: "\u8A91",
  \u{8bf4}: "\u8AAA",
  \u{8bf5}: "\u8AA6",
  \u{8bf6}: "\u8A92",
  \u{8bf7}: "\u8ACB",
  \u{8bf8}: "\u8AF8",
  \u{8bf9}: "\u8ACF",
  \u{8bfa}: "\u8AFE",
  \u{8bfb}: "\u8B80",
  \u{8bfc}: "\u8AD1",
  \u{8bfd}: "\u8AB9",
  \u{8bfe}: "\u8AB2",
  \u{8bff}: "\u8AC9",
  \u{8c00}: "\u8ADB",
  \u{8c01}: "\u8AB0",
  \u{8c02}: "\u8AD7",
  \u{8c03}: "\u8ABF",
  \u{8c04}: "\u8AC2",
  \u{8c05}: "\u8AD2",
  \u{8c06}: "\u8AC4",
  \u{8c07}: "\u8AB6",
  \u{8c08}: "\u8AC7",
  \u{8c09}: "\u8B85",
  \u{8c0a}: "\u8ABC",
  \u{8c0b}: "\u8B00",
  \u{8c0c}: "\u8AF6",
  \u{8c0d}: "\u8ADC",
  \u{8c0e}: "\u8B0A",
  \u{8c0f}: "\u8AEB",
  \u{8c10}: "\u8AE7",
  \u{8c11}: "\u8B14",
  \u{8c12}: "\u8B01",
  \u{8c13}: "\u8B02",
  \u{8c14}: "\u8AE4",
  \u{8c15}: "\u8AED",
  \u{8c16}: "\u8AFC",
  \u{8c17}: "\u8B92",
  \u{8c18}: "\u8AEE",
  \u{8c19}: "\u8AF3",
  \u{8c1a}: "\u8AFA",
  \u{8c1b}: "\u8AE6",
  \u{8c1c}: "\u8B0E",
  \u{8c1d}: "\u8ADE",
  \u{8c1e}: "\u8ADD",
  \u{8c1f}: "\u8B28",
  \u{8c20}: "\u8B9C",
  \u{8c21}: "\u8B16",
  \u{8c22}: "\u8B1D",
  \u{8c23}: "\u8B20",
  \u{8c24}: "\u8B17",
  \u{8c25}: "\u8B1A",
  \u{8c26}: "\u8B19",
  \u{8c27}: "\u8B10",
  \u{8c28}: "\u8B39",
  \u{8c29}: "\u8B3E",
  \u{8c2a}: "\u8B2B",
  \u{8c2b}: "\u8B7E",
  \u{8c2c}: "\u8B2C",
  \u{8c2d}: "\u8B5A",
  \u{8c2e}: "\u8B56",
  \u{8c2f}: "\u8B59",
  \u{8c30}: "\u8B95",
  \u{8c31}: "\u8B5C",
  \u{8c32}: "\u8B4E",
  \u{8c33}: "\u8B9E",
  \u{8c34}: "\u8B74",
  \u{8c35}: "\u8B6B",
  \u{8c36}: "\u8B96",
  \u{8c6e}: "\u8C76",
  \u{8d1c}: "\u8D13",
  \u{8d1d}: "\u8C9D",
  \u{8d1e}: "\u8C9E",
  \u{8d1f}: "\u8CA0",
  \u{8d21}: "\u8CA2",
  \u{8d22}: "\u8CA1",
  \u{8d23}: "\u8CAC",
  \u{8d24}: "\u8CE2",
  \u{8d25}: "\u6557",
  \u{8d26}: "\u8CEC",
  \u{8d27}: "\u8CA8",
  \u{8d28}: "\u8CEA",
  \u{8d29}: "\u8CA9",
  \u{8d2a}: "\u8CAA",
  \u{8d2b}: "\u8CA7",
  \u{8d2c}: "\u8CB6",
  \u{8d2d}: "\u8CFC",
  \u{8d2e}: "\u8CAF",
  \u{8d2f}: "\u8CAB",
  \u{8d30}: "\u8CB3",
  \u{8d31}: "\u8CE4",
  \u{8d32}: "\u8CC1",
  \u{8d33}: "\u8CB0",
  \u{8d34}: "\u8CBC",
  \u{8d35}: "\u8CB4",
  \u{8d36}: "\u8CBA",
  \u{8d37}: "\u8CB8",
  \u{8d38}: "\u8CBF",
  \u{8d39}: "\u8CBB",
  \u{8d3a}: "\u8CC0",
  \u{8d3b}: "\u8CBD",
  \u{8d3c}: "\u8CCA",
  \u{8d3d}: "\u8D04",
  \u{8d3e}: "\u8CC8",
  \u{8d3f}: "\u8CC4",
  \u{8d40}: "\u8CB2",
  \u{8d41}: "\u8CC3",
  \u{8d42}: "\u8CC2",
  \u{8d43}: "\u8D13",
  \u{8d44}: "\u8CC7",
  \u{8d45}: "\u8CC5",
  \u{8d46}: "\u8D10",
  \u{8d47}: "\u8CD5",
  \u{8d48}: "\u8CD1",
  \u{8d49}: "\u8CDA",
  \u{8d4a}: "\u8CD2",
  \u{8d4b}: "\u8CE6",
  \u{8d4c}: "\u8CED",
  \u{8d4d}: "\u9F4E",
  \u{8d4e}: "\u8D16",
  \u{8d4f}: "\u8CDE",
  \u{8d50}: "\u8CDC",
  \u{8d52}: "\u8CD9",
  \u{8d53}: "\u8CE1",
  \u{8d54}: "\u8CE0",
  \u{8d55}: "\u8CE7",
  \u{8d56}: "\u8CF4",
  \u{8d57}: "\u8CF5",
  \u{8d58}: "\u8D05",
  \u{8d59}: "\u8CFB",
  \u{8d5a}: "\u8CFA",
  \u{8d5b}: "\u8CFD",
  \u{8d5c}: "\u8CFE",
  \u{8d5d}: "\u8D0B",
  \u{8d5e}: "\u8D0A",
  \u{8d5f}: "\u8D07",
  \u{8d60}: "\u8D08",
  \u{8d61}: "\u8D0D",
  \u{8d62}: "\u8D0F",
  \u{8d63}: "\u8D1B",
  \u{8d75}: "\u8D99",
  \u{8d76}: "\u8D95",
  \u{8d8b}: "\u8DA8",
  \u{8db1}: "\u8DB2",
  \u{8db8}: "\u8E89",
  \u{8dc3}: "\u8E8D",
  \u{8dc4}: "\u8E4C",
  \u{8dde}: "\u8E92",
  \u{8df5}: "\u8E10",
  \u{8df7}: "\u8E7A",
  \u{8df8}: "\u8E55",
  \u{8df9}: "\u8E9A",
  \u{8dfb}: "\u8E8B",
  \u{8e0a}: "\u8E34",
  \u{8e0c}: "\u8E8A",
  \u{8e2a}: "\u8E64",
  \u{8e2c}: "\u8E93",
  \u{8e2f}: "\u8E91",
  \u{8e51}: "\u8EA1",
  \u{8e52}: "\u8E63",
  \u{8e70}: "\u8E95",
  \u{8e7f}: "\u8EA5",
  \u{8e8f}: "\u8EAA",
  \u{8e9c}: "\u8EA6",
  \u{8eaf}: "\u8EC0",
  \u{8eb0}: "\u9AD4",
  \u{8f66}: "\u8ECA",
  \u{8f67}: "\u8ECB",
  \u{8f68}: "\u8ECC",
  \u{8f69}: "\u8ED2",
  \u{8f6b}: "\u8ED4",
  \u{8f6c}: "\u8F49",
  \u{8f6d}: "\u8EDB",
  \u{8f6e}: "\u8F2A",
  \u{8f6f}: "\u8EDF",
  \u{8f70}: "\u8F5F",
  \u{8f71}: "\u8EF2",
  \u{8f72}: "\u8EFB",
  \u{8f73}: "\u8F64",
  \u{8f74}: "\u8EF8",
  \u{8f75}: "\u8EF9",
  \u{8f76}: "\u8EFC",
  \u{8f77}: "\u8EE4",
  \u{8f78}: "\u8EEB",
  \u{8f79}: "\u8F62",
  \u{8f7a}: "\u8EFA",
  \u{8f7b}: "\u8F15",
  \u{8f7c}: "\u8EFE",
  \u{8f7d}: "\u8F09",
  \u{8f7e}: "\u8F0A",
  \u{8f7f}: "\u8F4E",
  \u{8f81}: "\u8F07",
  \u{8f82}: "\u8F05",
  \u{8f83}: "\u8F03",
  \u{8f84}: "\u8F12",
  \u{8f85}: "\u8F14",
  \u{8f86}: "\u8F1B",
  \u{8f87}: "\u8F26",
  \u{8f88}: "\u8F29",
  \u{8f89}: "\u8F1D",
  \u{8f8a}: "\u8F25",
  \u{8f8b}: "\u8F1E",
  \u{8f8d}: "\u8F1F",
  \u{8f8e}: "\u8F1C",
  \u{8f8f}: "\u8F33",
  \u{8f90}: "\u8F3B",
  \u{8f91}: "\u8F2F",
  \u{8f93}: "\u8F38",
  \u{8f94}: "\u8F61",
  \u{8f95}: "\u8F45",
  \u{8f96}: "\u8F44",
  \u{8f97}: "\u8F3E",
  \u{8f98}: "\u8F46",
  \u{8f99}: "\u8F4D",
  \u{8f9a}: "\u8F54",
  \u{8f9e}: "\u8FAD",
  \u{8fa9}: "\u8FAF",
  \u{8fab}: "\u8FAE",
  \u{8fb9}: "\u908A",
  \u{8fbd}: "\u907C",
  \u{8fbe}: "\u9054",
  \u{8fc1}: "\u9077",
  \u{8fc7}: "\u904E",
  \u{8fc8}: "\u9081",
  \u{8fd0}: "\u904B",
  \u{8fd8}: "\u9084",
  \u{8fd9}: "\u9019",
  \u{8fdb}: "\u9032",
  \u{8fdc}: "\u9060",
  \u{8fdd}: "\u9055",
  \u{8fde}: "\u9023",
  \u{8fdf}: "\u9072",
  \u{8fe9}: "\u9087",
  \u{8ff3}: "\u9015",
  \u{8ff9}: "\u8DE1",
  \u{9002}: "\u9069",
  \u{9009}: "\u9078",
  \u{900a}: "\u905C",
  \u{9012}: "\u905E",
  \u{9026}: "\u9090",
  \u{903b}: "\u908F",
  \u{9057}: "\u907A",
  \u{9065}: "\u9059",
  \u{9093}: "\u9127",
  \u{909d}: "\u913A",
  \u{90ac}: "\u9114",
  \u{90ae}: "\u90F5",
  \u{90b9}: "\u9112",
  \u{90ba}: "\u9134",
  \u{90bb}: "\u9130",
  \u{90c3}: "\u5408",
  \u{90c4}: "\u9699",
  \u{90cf}: "\u90DF",
  \u{90d0}: "\u9136",
  \u{90d1}: "\u912D",
  \u{90d3}: "\u9106",
  \u{90e6}: "\u9148",
  \u{90e7}: "\u9116",
  \u{90f8}: "\u9132",
  \u{915d}: "\u919E",
  \u{9171}: "\u91AC",
  \u{917d}: "\u91C5",
  \u{917e}: "\u91C3",
  \u{917f}: "\u91C0",
  \u{9196}: "\u919E",
  \u{91ca}: "\u91CB",
  \u{91cc}: "\u88E1",
  \u{9208}: "\u923D",
  \u{9221}: "\u9418",
  \u{9246}: "\u947D",
  \u{9274}: "\u9451",
  \u{92ae}: "\u947E",
  \u{92bc}: "\u5249",
  \u{92fb}: "\u9451",
  \u{9318}: "\u939A",
  \u{9332}: "\u9304",
  \u{933e}: "\u93E8",
  \u{9452}: "\u9451",
  \u{9486}: "\u91D3",
  \u{9487}: "\u91D4",
  \u{9488}: "\u91DD",
  \u{9489}: "\u91D8",
  \u{948a}: "\u91D7",
  \u{948b}: "\u91D9",
  \u{948c}: "\u91D5",
  \u{948d}: "\u91F7",
  \u{948e}: "\u91FA",
  \u{948f}: "\u91E7",
  \u{9490}: "\u91E4",
  \u{9492}: "\u91E9",
  \u{9493}: "\u91E3",
  \u{9494}: "\u9346",
  \u{9495}: "\u91F9",
  \u{9496}: "\u935A",
  \u{9497}: "\u91F5",
  \u{9498}: "\u9203",
  \u{9499}: "\u9223",
  \u{949a}: "\u9208",
  \u{949b}: "\u9226",
  \u{949c}: "\u9245",
  \u{949d}: "\u920D",
  \u{949e}: "\u9214",
  \u{949f}: "\u9418",
  \u{94a0}: "\u9209",
  \u{94a1}: "\u92C7",
  \u{94a2}: "\u92FC",
  \u{94a3}: "\u9211",
  \u{94a4}: "\u9210",
  \u{94a5}: "\u9470",
  \u{94a6}: "\u6B3D",
  \u{94a7}: "\u921E",
  \u{94a8}: "\u93A2",
  \u{94a9}: "\u9264",
  \u{94aa}: "\u9227",
  \u{94ab}: "\u9201",
  \u{94ac}: "\u9225",
  \u{94ad}: "\u9204",
  \u{94ae}: "\u9215",
  \u{94af}: "\u9200",
  \u{94b0}: "\u923A",
  \u{94b1}: "\u9322",
  \u{94b2}: "\u9266",
  \u{94b3}: "\u9257",
  \u{94b4}: "\u9237",
  \u{94b5}: "\u7F3D",
  \u{94b6}: "\u9233",
  \u{94b7}: "\u9255",
  \u{94b8}: "\u923D",
  \u{94b9}: "\u9238",
  \u{94ba}: "\u925E",
  \u{94bb}: "\u947D",
  \u{94bc}: "\u926C",
  \u{94bd}: "\u926D",
  \u{94be}: "\u9240",
  \u{94bf}: "\u923F",
  \u{94c0}: "\u923E",
  \u{94c1}: "\u9435",
  \u{94c2}: "\u9251",
  \u{94c3}: "\u9234",
  \u{94c4}: "\u9460",
  \u{94c5}: "\u925B",
  \u{94c6}: "\u925A",
  \u{94c8}: "\u9230",
  \u{94c9}: "\u9249",
  \u{94ca}: "\u9248",
  \u{94cb}: "\u924D",
  \u{94cc}: "\u922E",
  \u{94cd}: "\u9239",
  \u{94ce}: "\u9438",
  \u{94cf}: "\u9276",
  \u{94d0}: "\u92AC",
  \u{94d1}: "\u92A0",
  \u{94d2}: "\u927A",
  \u{94d3}: "\u92E9",
  \u{94d5}: "\u92AA",
  \u{94d6}: "\u92EE",
  \u{94d7}: "\u92CF",
  \u{94d8}: "\u92E3",
  \u{94d9}: "\u9403",
  \u{94db}: "\u943A",
  \u{94dc}: "\u9285",
  \u{94dd}: "\u92C1",
  \u{94de}: "\u92B1",
  \u{94df}: "\u92A6",
  \u{94e0}: "\u93A7",
  \u{94e1}: "\u9358",
  \u{94e2}: "\u9296",
  \u{94e3}: "\u9291",
  \u{94e4}: "\u92CC",
  \u{94e5}: "\u92A9",
  \u{94e7}: "\u93F5",
  \u{94e8}: "\u9293",
  \u{94e9}: "\u93A9",
  \u{94ea}: "\u927F",
  \u{94eb}: "\u929A",
  \u{94ec}: "\u927B",
  \u{94ed}: "\u9298",
  \u{94ee}: "\u931A",
  \u{94ef}: "\u92AB",
  \u{94f0}: "\u9278",
  \u{94f1}: "\u92A5",
  \u{94f2}: "\u93DF",
  \u{94f3}: "\u9283",
  \u{94f4}: "\u940B",
  \u{94f5}: "\u92A8",
  \u{94f6}: "\u9280",
  \u{94f7}: "\u92A3",
  \u{94f8}: "\u9444",
  \u{94f9}: "\u9412",
  \u{94fa}: "\u92EA",
  \u{94fc}: "\u9338",
  \u{94fd}: "\u92F1",
  \u{94fe}: "\u93C8",
  \u{94ff}: "\u93D7",
  \u{9500}: "\u92B7",
  \u{9501}: "\u9396",
  \u{9502}: "\u92F0",
  \u{9503}: "\u92E5",
  \u{9504}: "\u92E4",
  \u{9505}: "\u934B",
  \u{9506}: "\u92EF",
  \u{9507}: "\u92E8",
  \u{9508}: "\u93FD",
  \u{9509}: "\u92BC",
  \u{950a}: "\u92DD",
  \u{950b}: "\u92D2",
  \u{950c}: "\u92C5",
  \u{950d}: "\u92F6",
  \u{950e}: "\u9426",
  \u{950f}: "\u9427",
  \u{9510}: "\u92B3",
  \u{9511}: "\u92BB",
  \u{9512}: "\u92C3",
  \u{9513}: "\u92DF",
  \u{9514}: "\u92E6",
  \u{9515}: "\u9312",
  \u{9516}: "\u9306",
  \u{9517}: "\u937A",
  \u{9518}: "\u9369",
  \u{9519}: "\u932F",
  \u{951a}: "\u9328",
  \u{951b}: "\u931B",
  \u{951c}: "\u9321",
  \u{951d}: "\u9340",
  \u{951e}: "\u9301",
  \u{951f}: "\u9315",
  \u{9521}: "\u932B",
  \u{9522}: "\u932E",
  \u{9523}: "\u947C",
  \u{9524}: "\u9318",
  \u{9525}: "\u9310",
  \u{9526}: "\u9326",
  \u{9527}: "\u9455",
  \u{9528}: "\u9341",
  \u{9529}: "\u9308",
  \u{952a}: "\u9343",
  \u{952b}: "\u9307",
  \u{952c}: "\u931F",
  \u{952d}: "\u9320",
  \u{952e}: "\u9375",
  \u{952f}: "\u92F8",
  \u{9530}: "\u9333",
  \u{9531}: "\u9319",
  \u{9532}: "\u9365",
  \u{9534}: "\u9347",
  \u{9535}: "\u93D8",
  \u{9536}: "\u9376",
  \u{9537}: "\u9354",
  \u{9538}: "\u9364",
  \u{9539}: "\u936C",
  \u{953a}: "\u937E",
  \u{953b}: "\u935B",
  \u{953c}: "\u93AA",
  \u{953e}: "\u9370",
  \u{953f}: "\u9384",
  \u{9540}: "\u934D",
  \u{9541}: "\u9382",
  \u{9542}: "\u93E4",
  \u{9543}: "\u93A1",
  \u{9544}: "\u9428",
  \u{9545}: "\u9387",
  \u{9546}: "\u93CC",
  \u{9547}: "\u93AE",
  \u{9549}: "\u9398",
  \u{954a}: "\u9477",
  \u{954b}: "\u9482",
  \u{954c}: "\u942B",
  \u{954d}: "\u93B3",
  \u{954e}: "\u93BF",
  \u{954f}: "\u93A6",
  \u{9550}: "\u93AC",
  \u{9551}: "\u938A",
  \u{9552}: "\u93B0",
  \u{9553}: "\u93B5",
  \u{9554}: "\u944C",
  \u{9555}: "\u9394",
  \u{9556}: "\u93E2",
  \u{9557}: "\u93DC",
  \u{9558}: "\u93DD",
  \u{9559}: "\u93CD",
  \u{955a}: "\u93F0",
  \u{955b}: "\u93DE",
  \u{955c}: "\u93E1",
  \u{955d}: "\u93D1",
  \u{955e}: "\u93C3",
  \u{955f}: "\u93C7",
  \u{9561}: "\u9414",
  \u{9562}: "\u941D",
  \u{9563}: "\u9410",
  \u{9564}: "\u93F7",
  \u{9565}: "\u9465",
  \u{9566}: "\u9413",
  \u{9567}: "\u946D",
  \u{9568}: "\u9420",
  \u{9569}: "\u9479",
  \u{956a}: "\u93F9",
  \u{956b}: "\u9419",
  \u{956c}: "\u944A",
  \u{956d}: "\u9433",
  \u{956e}: "\u9436",
  \u{956f}: "\u9432",
  \u{9570}: "\u942E",
  \u{9571}: "\u943F",
  \u{9572}: "\u9454",
  \u{9573}: "\u9463",
  \u{9574}: "\u945E",
  \u{9576}: "\u9472",
  \u{957f}: "\u9577",
  \u{9591}: "\u9592",
  \u{95a7}: "\u9B28",
  \u{95e8}: "\u9580",
  \u{95e9}: "\u9582",
  \u{95ea}: "\u9583",
  \u{95eb}: "\u9586",
  \u{95ed}: "\u9589",
  \u{95ee}: "\u554F",
  \u{95ef}: "\u95D6",
  \u{95f0}: "\u958F",
  \u{95f1}: "\u95C8",
  \u{95f2}: "\u9592",
  \u{95f3}: "\u958E",
  \u{95f4}: "\u9593",
  \u{95f5}: "\u9594",
  \u{95f6}: "\u958C",
  \u{95f7}: "\u60B6",
  \u{95f8}: "\u9598",
  \u{95f9}: "\u9B27",
  \u{95fa}: "\u95A8",
  \u{95fb}: "\u805E",
  \u{95fc}: "\u95E5",
  \u{95fd}: "\u95A9",
  \u{95fe}: "\u95AD",
  \u{95ff}: "\u95D3",
  \u{9600}: "\u95A5",
  \u{9601}: "\u95A3",
  \u{9602}: "\u95A1",
  \u{9603}: "\u95AB",
  \u{9604}: "\u9B2E",
  \u{9605}: "\u95B1",
  \u{9606}: "\u95AC",
  \u{9608}: "\u95BE",
  \u{9609}: "\u95B9",
  \u{960a}: "\u95B6",
  \u{960b}: "\u9B29",
  \u{960c}: "\u95BF",
  \u{960d}: "\u95BD",
  \u{960e}: "\u95BB",
  \u{960f}: "\u95BC",
  \u{9610}: "\u95E1",
  \u{9611}: "\u95CC",
  \u{9612}: "\u95C3",
  \u{9614}: "\u95CA",
  \u{9615}: "\u95CB",
  \u{9616}: "\u95D4",
  \u{9617}: "\u95D0",
  \u{9619}: "\u95D5",
  \u{961a}: "\u95DE",
  \u{961f}: "\u968A",
  \u{9633}: "\u967D",
  \u{9634}: "\u9670",
  \u{9635}: "\u9663",
  \u{9636}: "\u968E",
  \u{9645}: "\u969B",
  \u{9646}: "\u9678",
  \u{9647}: "\u96B4",
  \u{9648}: "\u9673",
  \u{9649}: "\u9658",
  \u{9655}: "\u965D",
  \u{9667}: "\u9689",
  \u{9668}: "\u9695",
  \u{9669}: "\u96AA",
  \u{968f}: "\u96A8",
  \u{9690}: "\u96B1",
  \u{96b6}: "\u96B8",
  \u{96bd}: "\u96CB",
  \u{96be}: "\u96E3",
  \u{96cf}: "\u96DB",
  \u{96e0}: "\u8B8E",
  \u{96f3}: "\u9742",
  \u{96fe}: "\u9727",
  \u{9701}: "\u973D",
  \u{9709}: "\u9EF4",
  \u{972d}: "\u9744",
  \u{9753}: "\u975A",
  \u{9759}: "\u975C",
  \u{9763}: "\u9762",
  \u{9765}: "\u9768",
  \u{9791}: "\u97C3",
  \u{9792}: "\u6A47",
  \u{97af}: "\u97C9",
  \u{97e6}: "\u97CB",
  \u{97e7}: "\u97CC",
  \u{97e8}: "\u97CD",
  \u{97e9}: "\u97D3",
  \u{97ea}: "\u97D9",
  \u{97eb}: "\u97DE",
  \u{97ec}: "\u97DC",
  \u{97f5}: "\u97FB",
  \u{9875}: "\u9801",
  \u{9876}: "\u9802",
  \u{9877}: "\u9803",
  \u{9878}: "\u9807",
  \u{9879}: "\u9805",
  \u{987a}: "\u9806",
  \u{987b}: "\u9808",
  \u{987c}: "\u980A",
  \u{987d}: "\u9811",
  \u{987e}: "\u9867",
  \u{987f}: "\u9813",
  \u{9880}: "\u980E",
  \u{9881}: "\u9812",
  \u{9882}: "\u980C",
  \u{9883}: "\u980F",
  \u{9884}: "\u9810",
  \u{9885}: "\u9871",
  \u{9886}: "\u9818",
  \u{9887}: "\u9817",
  \u{9888}: "\u9838",
  \u{9889}: "\u9821",
  \u{988a}: "\u9830",
  \u{988b}: "\u9832",
  \u{988c}: "\u981C",
  \u{988d}: "\u6F41",
  \u{988f}: "\u9826",
  \u{9890}: "\u9824",
  \u{9891}: "\u983B",
  \u{9893}: "\u9839",
  \u{9894}: "\u9837",
  \u{9896}: "\u7A4E",
  \u{9897}: "\u9846",
  \u{9898}: "\u984C",
  \u{9899}: "\u9852",
  \u{989a}: "\u984E",
  \u{989b}: "\u9853",
  \u{989c}: "\u984F",
  \u{989d}: "\u984D",
  \u{989e}: "\u9873",
  \u{989f}: "\u9862",
  \u{98a0}: "\u985B",
  \u{98a1}: "\u9859",
  \u{98a2}: "\u9865",
  \u{98a4}: "\u986B",
  \u{98a5}: "\u986C",
  \u{98a6}: "\u9870",
  \u{98a7}: "\u9874",
  \u{98ce}: "\u98A8",
  \u{98d1}: "\u98AE",
  \u{98d2}: "\u98AF",
  \u{98d3}: "\u98B6",
  \u{98d4}: "\u98B8",
  \u{98d5}: "\u98BC",
  \u{98d7}: "\u98C0",
  \u{98d8}: "\u98C4",
  \u{98d9}: "\u98C6",
  \u{98da}: "\u98C8",
  \u{98de}: "\u98DB",
  \u{98e8}: "\u9957",
  \u{990d}: "\u995C",
  \u{9965}: "\u98E2",
  \u{9966}: "\u98E5",
  \u{9967}: "\u9933",
  \u{9968}: "\u98E9",
  \u{9969}: "\u993C",
  \u{996a}: "\u98EA",
  \u{996b}: "\u98EB",
  \u{996c}: "\u98ED",
  \u{996d}: "\u98EF",
  \u{996e}: "\u98F2",
  \u{996f}: "\u991E",
  \u{9970}: "\u98FE",
  \u{9971}: "\u98FD",
  \u{9972}: "\u98FC",
  \u{9973}: "\u98FF",
  \u{9974}: "\u98F4",
  \u{9975}: "\u990C",
  \u{9976}: "\u9952",
  \u{9977}: "\u9909",
  \u{9978}: "\u9904",
  \u{9979}: "\u990E",
  \u{997a}: "\u9903",
  \u{997b}: "\u990F",
  \u{997c}: "\u9905",
  \u{997d}: "\u9911",
  \u{997f}: "\u9913",
  \u{9980}: "\u9918",
  \u{9981}: "\u9912",
  \u{9983}: "\u991C",
  \u{9984}: "\u991B",
  \u{9985}: "\u9921",
  \u{9986}: "\u9928",
  \u{9987}: "\u9937",
  \u{9988}: "\u994B",
  \u{9989}: "\u9936",
  \u{998a}: "\u993F",
  \u{998b}: "\u995E",
  \u{998d}: "\u9943",
  \u{998e}: "\u993A",
  \u{998f}: "\u993E",
  \u{9990}: "\u9948",
  \u{9991}: "\u9949",
  \u{9992}: "\u9945",
  \u{9993}: "\u994A",
  \u{9994}: "\u994C",
  \u{9995}: "\u995F",
  \u{9a03}: "\u5446",
  \u{9a6c}: "\u99AC",
  \u{9a6d}: "\u99AD",
  \u{9a6e}: "\u99B1",
  \u{9a6f}: "\u99B4",
  \u{9a70}: "\u99B3",
  \u{9a71}: "\u9A45",
  \u{9a73}: "\u99C1",
  \u{9a74}: "\u9A62",
  \u{9a75}: "\u99D4",
  \u{9a76}: "\u99DB",
  \u{9a77}: "\u99DF",
  \u{9a78}: "\u99D9",
  \u{9a79}: "\u99D2",
  \u{9a7a}: "\u9A36",
  \u{9a7b}: "\u99D0",
  \u{9a7c}: "\u99DD",
  \u{9a7d}: "\u99D1",
  \u{9a7e}: "\u99D5",
  \u{9a7f}: "\u9A5B",
  \u{9a80}: "\u99D8",
  \u{9a81}: "\u9A4D",
  \u{9a82}: "\u7F75",
  \u{9a84}: "\u9A55",
  \u{9a85}: "\u9A4A",
  \u{9a86}: "\u99F1",
  \u{9a87}: "\u99ED",
  \u{9a88}: "\u99E2",
  \u{9a8a}: "\u9A6A",
  \u{9a8b}: "\u9A01",
  \u{9a8c}: "\u9A57",
  \u{9a8e}: "\u99F8",
  \u{9a8f}: "\u99FF",
  \u{9a90}: "\u9A0F",
  \u{9a91}: "\u9A0E",
  \u{9a92}: "\u9A0D",
  \u{9a93}: "\u9A05",
  \u{9a96}: "\u9A42",
  \u{9a97}: "\u9A19",
  \u{9a98}: "\u9A2D",
  \u{9a9a}: "\u9A37",
  \u{9a9b}: "\u9A16",
  \u{9a9c}: "\u9A41",
  \u{9a9d}: "\u9A2E",
  \u{9a9e}: "\u9A2B",
  \u{9a9f}: "\u9A38",
  \u{9aa0}: "\u9A43",
  \u{9aa1}: "\u9A3E",
  \u{9aa2}: "\u9A44",
  \u{9aa3}: "\u9A4F",
  \u{9aa4}: "\u9A5F",
  \u{9aa5}: "\u9A65",
  \u{9aa7}: "\u9A64",
  \u{9ac5}: "\u9ACF",
  \u{9acb}: "\u9AD6",
  \u{9acc}: "\u9AD5",
  \u{9b13}: "\u9B22",
  \u{9b47}: "\u9B58",
  \u{9b49}: "\u9B4E",
  \u{9c7c}: "\u9B5A",
  \u{9c7d}: "\u9B5B",
  \u{9c7f}: "\u9B77",
  \u{9c81}: "\u9B6F",
  \u{9c82}: "\u9B74",
  \u{9c85}: "\u9B81",
  \u{9c86}: "\u9B83",
  \u{9c87}: "\u9BF0",
  \u{9c88}: "\u9C78",
  \u{9c8a}: "\u9B93",
  \u{9c8b}: "\u9B92",
  \u{9c8d}: "\u9B91",
  \u{9c8e}: "\u9C5F",
  \u{9c8f}: "\u9B8D",
  \u{9c90}: "\u9B90",
  \u{9c91}: "\u9BAD",
  \u{9c92}: "\u9B9A",
  \u{9c94}: "\u9BAA",
  \u{9c95}: "\u9B9E",
  \u{9c96}: "\u9BA6",
  \u{9c97}: "\u9C02",
  \u{9c99}: "\u9C60",
  \u{9c9a}: "\u9C6D",
  \u{9c9b}: "\u9BAB",
  \u{9c9c}: "\u9BAE",
  \u{9c9d}: "\u9BBA",
  \u{9c9e}: "\u9BD7",
  \u{9c9f}: "\u9C58",
  \u{9ca0}: "\u9BC1",
  \u{9ca1}: "\u9C7A",
  \u{9ca2}: "\u9C31",
  \u{9ca3}: "\u9C39",
  \u{9ca4}: "\u9BC9",
  \u{9ca5}: "\u9C23",
  \u{9ca6}: "\u9C37",
  \u{9ca7}: "\u9BC0",
  \u{9ca8}: "\u9BCA",
  \u{9ca9}: "\u9BC7",
  \u{9cab}: "\u9BFD",
  \u{9cad}: "\u9BD6",
  \u{9cae}: "\u9BEA",
  \u{9cb0}: "\u9BEB",
  \u{9cb1}: "\u9BE1",
  \u{9cb2}: "\u9BE4",
  \u{9cb3}: "\u9BE7",
  \u{9cb4}: "\u9BDD",
  \u{9cb5}: "\u9BE2",
  \u{9cb6}: "\u9BF0",
  \u{9cb7}: "\u9BDB",
  \u{9cb8}: "\u9BE8",
  \u{9cba}: "\u9BF4",
  \u{9cbb}: "\u9BD4",
  \u{9cbc}: "\u9C5D",
  \u{9cbd}: "\u9C08",
  \u{9cbf}: "\u9C68",
  \u{9cc1}: "\u9C1B",
  \u{9cc3}: "\u9C13",
  \u{9cc4}: "\u9C77",
  \u{9cc5}: "\u9C0D",
  \u{9cc6}: "\u9C12",
  \u{9cc7}: "\u9C09",
  \u{9cca}: "\u9BFF",
  \u{9ccb}: "\u9C20",
  \u{9ccc}: "\u9C32",
  \u{9ccd}: "\u9C2D",
  \u{9cce}: "\u9C28",
  \u{9ccf}: "\u9C25",
  \u{9cd0}: "\u9C29",
  \u{9cd1}: "\u9C1F",
  \u{9cd2}: "\u9C1C",
  \u{9cd3}: "\u9C33",
  \u{9cd4}: "\u9C3E",
  \u{9cd5}: "\u9C48",
  \u{9cd6}: "\u9C49",
  \u{9cd7}: "\u9C3B",
  \u{9cd8}: "\u9C35",
  \u{9cd9}: "\u9C45",
  \u{9cdb}: "\u9C3C",
  \u{9cdc}: "\u9C56",
  \u{9cdd}: "\u9C54",
  \u{9cde}: "\u9C57",
  \u{9cdf}: "\u9C52",
  \u{9ce2}: "\u9C67",
  \u{9ce3}: "\u9C63",
  \u{9d8f}: "\u96DE",
  \u{9dc4}: "\u96DE",
  \u{9e1f}: "\u9CE5",
  \u{9e20}: "\u9CE9",
  \u{9e21}: "\u96DE",
  \u{9e22}: "\u9CF6",
  \u{9e23}: "\u9CF4",
  \u{9e25}: "\u9DD7",
  \u{9e26}: "\u9D09",
  \u{9e27}: "\u9DAC",
  \u{9e28}: "\u9D07",
  \u{9e29}: "\u9D06",
  \u{9e2a}: "\u9D23",
  \u{9e2b}: "\u9D87",
  \u{9e2c}: "\u9E15",
  \u{9e2d}: "\u9D28",
  \u{9e2e}: "\u9D1E",
  \u{9e2f}: "\u9D26",
  \u{9e30}: "\u9D12",
  \u{9e31}: "\u9D1F",
  \u{9e32}: "\u9D1D",
  \u{9e33}: "\u9D1B",
  \u{9e35}: "\u9D15",
  \u{9e36}: "\u9DE5",
  \u{9e37}: "\u9DD9",
  \u{9e38}: "\u9D2F",
  \u{9e39}: "\u9D30",
  \u{9e3a}: "\u9D42",
  \u{9e3b}: "\u9D34",
  \u{9e3c}: "\u9D43",
  \u{9e3d}: "\u9D3F",
  \u{9e3e}: "\u9E1E",
  \u{9e3f}: "\u9D3B",
  \u{9e41}: "\u9D53",
  \u{9e42}: "\u9E1D",
  \u{9e43}: "\u9D51",
  \u{9e44}: "\u9D60",
  \u{9e45}: "\u9D5D",
  \u{9e46}: "\u9D52",
  \u{9e47}: "\u9DF4",
  \u{9e48}: "\u9D5C",
  \u{9e49}: "\u9D61",
  \u{9e4a}: "\u9D72",
  \u{9e4b}: "\u9D93",
  \u{9e4c}: "\u9D6A",
  \u{9e4e}: "\u9D6F",
  \u{9e4f}: "\u9D6C",
  \u{9e50}: "\u9D6E",
  \u{9e51}: "\u9D89",
  \u{9e52}: "\u9D8A",
  \u{9e55}: "\u9D98",
  \u{9e56}: "\u9DA1",
  \u{9e57}: "\u9D9A",
  \u{9e58}: "\u9DBB",
  \u{9e59}: "\u9D96",
  \u{9e5a}: "\u9DBF",
  \u{9e5b}: "\u9DA5",
  \u{9e5c}: "\u9DA9",
  \u{9e5e}: "\u9DC2",
  \u{9e61}: "\u9DBA",
  \u{9e63}: "\u9DBC",
  \u{9e64}: "\u9DB4",
  \u{9e65}: "\u9DD6",
  \u{9e66}: "\u9E1A",
  \u{9e67}: "\u9DD3",
  \u{9e68}: "\u9DDA",
  \u{9e69}: "\u9DEF",
  \u{9e6a}: "\u9DE6",
  \u{9e6b}: "\u9DF2",
  \u{9e6c}: "\u9DF8",
  \u{9e6d}: "\u9DFA",
  \u{9e6f}: "\u9E07",
  \u{9e70}: "\u9DF9",
  \u{9e71}: "\u9E0C",
  \u{9e73}: "\u9E1B",
  \u{9e7e}: "\u9E7A",
  \u{9ea6}: "\u9EA5",
  \u{9eb8}: "\u9EA9",
  \u{9ebd}: "\u9EBC",
  \u{9ec4}: "\u9EC3",
  \u{9ec9}: "\u9ECC",
  \u{9ee1}: "\u9EF6",
  \u{9ee9}: "\u9EF7",
  \u{9eea}: "\u9EF2",
  \u{9efe}: "\u9EFD",
  \u{9f0b}: "\u9EFF",
  \u{9f0d}: "\u9F09",
  \u{9f39}: "\u9F34",
  \u{9f50}: "\u9F4A",
  \u{9f51}: "\u9F4F",
  \u{9f76}: "\u984E",
  \u{9f7f}: "\u9F52",
  \u{9f80}: "\u9F54",
  \u{9f83}: "\u9F5F",
  \u{9f84}: "\u9F61",
  \u{9f85}: "\u9F59",
  \u{9f86}: "\u9F60",
  \u{9f87}: "\u9F5C",
  \u{9f88}: "\u9F66",
  \u{9f89}: "\u9F6C",
  \u{9f8a}: "\u9F6A",
  \u{9f8b}: "\u9F72",
  \u{9f8c}: "\u9F77",
  \u{9f99}: "\u9F8D",
  \u{9f9a}: "\u9F94",
  \u{9f9b}: "\u9F95",
  \u{9f9f}: "\u9F9C"
};

// src/routes/reference.ts
var books = ["\u8AAA\u6587", "\u96C6\u97FB", "\u5EB7\u7199", "\u532F\u7E82", "\u6F22\u5927"], fields = [
  "\u7570\u9AD4\u5B57",
  "\u5B57\u5F62\u8B8A\u9AD4",
  "\u5B57\u5F62\u63CF\u8FF0",
  "\u90E8\u4EF6\u6AA2\u7D22",
  "\u5169\u5206",
  "\u7E3D\u7B46\u756B\u6578",
  "\u90E8\u9996\u9918\u7B46",
  "\u4E94\u7B46\u756B",
  "\u4E94\u7B4686",
  "\u4E94\u7B4698",
  "\u4E94\u7B4606",
  "\u5009\u9821\u4E09\u4EE3",
  "\u5009\u9821\u4E94\u4EE3",
  "\u5009\u9821\u516D\u4EE3",
  "\u5C71\u4EBA"
], convert2 = (text, table) => Array.from(text, (c) => table[c] ?? c).join(""), referenceRoutes = new Elysia().post("/words/reference", ({ body }) => {
  let { field, text, point, offset = 0 } = body, terms = text.trim().split(/\s+/).filter(Boolean);
  if (!terms.length)
    return { entries: [], nextCursor: null };
  let limit = 50;
  if (field === "\u8B80\u97F3\u5019\u9078") {
    if (!point)
      throw Error("\u8BF7\u9009\u62E9\u8BFB\u97F3\u5019\u9009\u7684\u8BED\u8A00\u70B9");
    let match = Array.from(/* @__PURE__ */ new Set([...text, ...convert2(text, t2s_char_default), ...convert2(text, s2t_char_default)])).filter((c) => /\p{Script=Han}/u.test(c)).map((c) => `"${c}"`).join(" OR ");
    if (!match)
      return { entries: [], nextCursor: null };
    let rows = dbClient.query(`SELECT DISTINCT \u5B57\u7D44 AS head, \u8B80\u97F3 AS ipa, \u8A9E\u8A00 AS point
      FROM langs WHERE langs MATCH ? ORDER BY head, ipa LIMIT ? OFFSET ?`).all(`\u5B57\u7D44 : (${match}) AND \u8A9E\u8A00 : "${point.replace(/"/g, '""')}"`, limit + 1, offset);
    return { entries: rows.slice(0, limit), nextCursor: rows.length > limit ? offset + limit : null };
  }
  let selected = field === "\u5168\u90E8\u8FAD\u5178" ? books : [field], params = [], queries = selected.map((key) => {
    if (![...books, ...fields].includes(key))
      throw Error("\u672A\u77E5\u7684\u8F9E\u5178\u9879\u76EE");
    let where;
    if (books.includes(key))
      where = terms.map((term) => {
        let forms = [.../* @__PURE__ */ new Set([term, convert2(term, t2s_char_default), convert2(term, s2t_char_default)])];
        return params.push(...forms), "(" + forms.map(() => "instr(value, ?) > 0").join(" OR ") + ")";
      }).join(" AND ");
    else if (key === "\u90E8\u4EF6\u6AA2\u7D22" || key === "\u5B57\u5F62\u63CF\u8FF0") {
      let parts = [...new Set(convert2(terms.join(""), radical_forms_default))];
      params.push(...parts), where = parts.map(() => "instr(value, ?) > 0").join(" AND ");
    } else {
      let prefix = /^(\u5009\u9821|\u4E94\u7B46\d|\u5C71\u4EBA)/.test(key);
      params.push(...terms.map((v) => " " + (key === "\u90E8\u9996\u9918\u7B46" ? v.replaceAll("-", "f") : v).toLowerCase() + (prefix ? "" : " "))), where = terms.map(() => "instr(' ' || lower(value) || ' ', ?) > 0").join(" OR ");
    }
    let column = books.includes(key) ? `replace("${key}", ' ', '')` : `replace("${key}", char(9), ' ')`;
    return `SELECT head, '${key}' AS field, value AS note FROM
      (SELECT \u6F22\u5B57 AS head, ${column} AS value FROM mcpdict) WHERE ${where}`;
  }), rows = dbClient.query(queries.join(" UNION ALL ") + " ORDER BY head, field LIMIT ? OFFSET ?").all(...params, limit + 1, offset);
  return { entries: rows.slice(0, limit), nextCursor: rows.length > limit ? offset + limit : null };
}, { body: t.Object({
  field: t.String(),
  text: t.String({ maxLength: 200 }),
  point: t.Optional(t.String()),
  offset: t.Optional(t.Integer({ minimum: 0 }))
}) });

// src/trial.ts
import { Database as Database3 } from "bun:sqlite";
var phrase = (s) => '"' + s.replaceAll('"', '""') + '"', table = t.String({ maxLength: 120 }), trial = new Elysia().get("/snapshot", () => ({
  ...dbClient.query("select * from site_coordinates").get(),
  tables: dbClient.query("select \u7C21\u7A31,\u884C\u653F\u5340\u7D1A\u5225,\u7248\u672C,\u6B77\u53F2\u97F3,\u65B9\u8A00\u5CF6,\u5B57\u8868\u4F86\u6E90 from info").all()
})).post("/readings", ({ body: { points, chars, withIds } }) => tableReadings(dbClient, points, chars, withIds), {
  body: t.Object({
    points: t.Optional(t.Array(table, { maxItems: 64 })),
    chars: t.Optional(t.String({ maxLength: 120 })),
    withIds: t.Optional(t.Boolean())
  })
}).post("/entry", ({ body }) => {
  let char = Array.from(body.char || "")[0];
  if (!char)
    return null;
  return dbClient.query("select * from mcpdict where \u6F22\u5B57 match ?").get(phrase(char));
}, { body: t.Object({ char: t.String({ maxLength: 10 }) }) }).post("/pick", ({ body: { level, point, candidates } }) => {
  let first = level === 0 ? 3 : Math.max(2, (level - 1) * 2000 + 1), last = level === 0 ? 6000 : level * 2000, data = dbClient.query("select \u6F22\u5B57 from mcpdict where rowid between ? and ?").all(first, last);
  if (candidates)
    return data.map((row) => row.\u{6f22}\u{5b57});
  for (let i = 0;i < 100; i++) {
    let c = data[Math.floor(Math.random() * data.length)]?.\u{6f22}\u{5b57};
    if (c && (!point || dbClient.query("select rowid from langs where langs match ? limit 1").get("\u5B57\u7D44 : " + phrase(c) + " AND \u8A9E\u8A00 : " + phrase(point))))
      return c;
  }
  throw Error("\u8BF7\u66F4\u6362\u96BE\u5EA6\u6216\u8BED\u8A00");
}, { body: t.Object({ level: t.Integer({ minimum: 0, maximum: 3 }), point: t.Optional(table), candidates: t.Optional(t.Boolean()) }) }).post("/word-table", ({ body: { point } }) => {
  let words = new Database3(localDatabase("wordlists.sqlite"), { readonly: !0 });
  try {
    return words.query("select head,ipa,note,spelling from words join archives a on archive=a.id where a.source != '\u65B9\u97F3\u5716\u9451' and a.point=?").all(point);
  } finally {
    words.close();
  }
}, { body: t.Object({ point: table }) });

// src/online.ts
import { Database as Database4 } from "bun:sqlite";
var latest, pending = /* @__PURE__ */ new Map, jobs = 0;
async function run(input) {
  if (jobs >= 6)
    throw Error("\u6B63\u5728\u63D0\u53D6\u591A\u4EFD\u8868\u683C\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002");
  let python = "python3", script = "scripts/online_tables.py", proc = Bun.spawn([python, "-I", "-B", script], {
    stdin: new Blob([JSON.stringify(input)]),
    stdout: "pipe",
    stderr: "ignore"
  });
  jobs++;
  let timeout = setTimeout(() => proc.kill(), 90000);
  try {
    let [raw, code] = await Promise.all([
      new Response(proc.stdout).text(),
      proc.exited
    ]);
    if (code || !raw)
      throw Error("\u8BFB\u53D6\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002");
    let result = JSON.parse(raw);
    if (result.error)
      throw Error(result.error);
    return result;
  } finally {
    jobs--, clearTimeout(timeout);
  }
}
var checkedAt = 0;
async function manifest(revision = "") {
  if (latest && (revision === latest.revision || !revision && Date.now() - checkedAt < 60000))
    return latest;
  let request = pending.get(revision);
  if (!request) {
    let previous = latest;
    request = run({
      action: "catalog",
      revision,
      known: previous?.revision
    }).then((catalog) => {
      if ("unchanged" in catalog) {
        if (previous?.revision === catalog.revision) {
          if (!revision)
            checkedAt = Date.now();
          return previous;
        }
        throw Error("\u5728\u7EBF\u76EE\u5F55\u7248\u672C\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u91CD\u65B0\u66F4\u65B0\u76EE\u5F55\u3002");
      }
      if (!revision)
        latest = catalog, checkedAt = Date.now();
      return catalog;
    }).finally(() => pending.delete(revision)), pending.set(revision, request);
  }
  return request;
}
function canonicalText({
  kind,
  name,
  metadata,
  rows
}) {
  let fields = Object.keys(metadata).filter((key) => kind !== "word" || key !== "sourceRevision").sort().map((key) => [key, metadata[key]]);
  return JSON.stringify(["MCPDict-v1", kind, name, fields, rows]);
}
function characters(db, name) {
  let phrase = '"' + name.replaceAll('"', '""') + '"', records = db.query("SELECT * FROM info WHERE info MATCH ? AND \u7C21\u7A31=?").all("\u7C21\u7A31:" + phrase, name);
  if (records.length !== 1)
    return null;
  let metadata = records[0];
  for (let k of ["\u89E3\u6790\u65E5\u5FD7", "\u540C\u97F3\u5B57\u8868", "\u97F3\u7BC0\u6578", "\u4E0D\u5E36\u8ABF\u97F3\u7BC0\u6578"])
    delete metadata[k];
  let system = db.query("SELECT system FROM site_coordinates").get();
  if (!system)
    return null;
  metadata.coordinateSystem = system.system;
  let rows = db.query("SELECT \u5B57\u7D44,\u8B80\u97F3,\u8A3B\u91CB FROM langs WHERE langs MATCH ? AND \u8A9E\u8A00=? ORDER BY rowid").values("\u8A9E\u8A00:" + phrase, name);
  return rows.length ? { metadata, rows } : null;
}
function vocabulary(db, name) {
  let records = db.query("SELECT id,metadata,count FROM archives WHERE source='MCPDict' AND point=?").all(name);
  if (records.length !== 1 || records[0].id !== "MCPDict/" + name)
    return null;
  let archive = records[0], metadata = JSON.parse(archive.metadata), rows = db.query("SELECT head,ipa,note,spelling FROM words WHERE archive=? ORDER BY rowid").values(archive.id);
  if (!rows.length || rows.length !== archive.count)
    return null;
  return { metadata, rows };
}
function serverDigest(db, { kind, name }) {
  let content = kind === "char" ? characters(db, name) : vocabulary(db, name);
  if (!content || content.metadata.\u{7c21}\u{7a31} !== name)
    return null;
  return new Bun.CryptoHasher("sha256").update(canonicalText({ kind, name, ...content })).digest("hex");
}
var digests = /* @__PURE__ */ new Map;
function check2(items) {
  let words;
  try {
    return items.map(({ kind, name }) => {
      let key = kind + ":" + name, digest = digests.get(key) ?? null;
      if (!digest)
        try {
          let db = kind === "char" ? dbClient : words ??= new Database4(localDatabase("wordlists.sqlite"), {
            readonly: !0
          });
          if (digest = serverDigest(db, { kind, name }), digest)
            digests.set(key, digest);
        } catch {
          digest = null;
        }
      return { kind, name, digest };
    });
  } finally {
    words?.close();
  }
}
var target = {
  kind: t.Union([t.Literal("char"), t.Literal("word")]),
  name: t.String({ minLength: 1, maxLength: 120 })
}, sha = t.String({ pattern: "^[a-f0-9]{40}$" }), online = new Elysia({ prefix: "/online" }).get("/catalog", async () => {
  let { revision, tables } = await manifest();
  return {
    revision,
    tables: tables.map(({ metadata, ...summary }) => summary)
  };
}).post("/extract", async ({ body }) => {
  let { revision, kind, name, blob } = body, { tables } = await manifest(revision), item = tables.find((t2) => t2.kind === kind && t2.name === name && t2.blob === blob);
  if (!item)
    throw Error("\u8868\u683C\u548C\u5DF2\u9A8C\u8BC1\u7684\u7248\u672C\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u66F4\u65B0\u76EE\u5F55\u540E\u91CD\u8BD5\u3002");
  return run({ action: "extract", item, revision });
}, { body: t.Object({ ...target, revision: sha, blob: sha }) }).post("/check", ({ body }) => ({ items: check2(body.items) }), {
  body: t.Object({ items: t.Array(t.Object(target), { maxItems: 64 }) })
});

// src/index.ts
enablePersonalSearch();
initializeSearch();
var state = queryDialectInfos(), flags = JSON.parse(readFileSync(join2(dataDir, "flags.json"), "utf8"));
if (!state.dialectNames.length || !Array.isArray(flags.history) || !Array.isArray(flags.island))
  throw Error("Invalid dictionary snapshot");
var app = new Elysia().state(state).onAfterHandle(({ response }) => response instanceof Response ? response : { success: !0, data: response }).onError(({ code, error, set: set2 }) => {
  if (code === "NOT_FOUND")
    return set2.status = 404, { success: !1, message: "\u672A\u627E\u5230\u8BE5\u63A5\u53E3" };
  set2.status = code === "VALIDATION" || code === "PARSE" ? 400 : 422;
  let reason = String(error?.message ?? "");
  return { success: !1, message: /^(\u8BF7|\u672A\u627E\u5230|\u6682\u65F6|\u6682\u65E0|\u53EA\u652F\u6301|\u5F53|\u5355\u6B21|\u65E0\u6CD5|\u6B63\u5728|\u8868\u683C|\u8BFB\u53D6\u5931\u8D25|\u5728\u7EBF|\u7248\u672C|\u6CA1\u6709|\u4E0D\u652F\u6301|GitHub \u6682\u65F6)/.test(reason) && reason.length < 100 && !/[\r\n]/.test(reason) ? reason : "\u8BF7\u6C42\u65E0\u6CD5\u5904\u7406\uFF0C\u8BF7\u68C0\u67E5\u67E5\u8BE2\u6761\u4EF6\u6216\u7A0D\u540E\u91CD\u8BD5\u3002" };
}).get("/health", () => ({ release: "R11f", queryRevision: 116, points: state.dialectNames.length })).get("/flags", () => flags).use(dialectRoutes).use(charRoutes).use(wordRoutes).use(referenceRoutes).use(trial).use(online).compile(), server = Bun.serve({
  port: Number(process.env.PORT || 3000),
  hostname: process.env.MCPDICT_HOST || "127.0.0.1",
  idleTimeout: 120,
  maxRequestBodySize: 2097152,
  async fetch(request) {
    let url = new URL(request.url);
    if (!url.pathname.startsWith("/api/"))
      return new Response("Not found", { status: 404 });
    if (request.method !== "POST" && request.method !== "GET")
      return new Response("", { status: 405 });
    if (request.method === "POST" && request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
      return Response.json({ success: !1, message: "\u8BF7\u4F7F\u7528 JSON" }, { status: 415 });
    url.pathname = url.pathname.slice(4);
    let response = await app.handle(new Request(url, request));
    return response.headers.set("Cache-Control", "no-store"), response.headers.set("X-Content-Type-Options", "nosniff"), response;
  }
});
console.log("MCPDict R11f API", server.port, state.dialectNames.length);
