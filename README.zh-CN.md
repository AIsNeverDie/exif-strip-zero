# exif-strip-zero

[![npm version](https://img.shields.io/npm/v/exif-strip-zero?color=cb3837&logo=npm)](https://www.npmjs.com/package/exif-strip-zero)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-success)](package.json)
[![Lossless](https://img.shields.io/badge/re--encode-0%20bit--exact-brightgreen)](src/ExifRedactEngine.ts)

[English](README.md) | **简体中文**

**零外部依赖、无损二进制图片 EXIF / GPS / XMP / IPTC 与内嵌缩略图抹除库**（支持 JPEG / PNG / WebP）。纯 TypeScript/JS 实现，`< 2ms` 完成切片，无需安装 Perl（`ExifTool`）或 C++ 原生编译依赖（`sharp`/`libvips`），原生支持 Node.js、CLI、浏览器与 **n8n**。

> 由 [Drop & Clean (BrandNew AI Studio)](https://dropcleandone.com/zh-CN/tools/strip-photo-gps/) 构建与维护——100% 浏览器本地运行、零上传的隐私媒体与文档处理套件。

## 核心优势

* **零重编码（100% 原画质无损）**：直接在 `Uint8Array` 上物理切除元数据块（JPEG 的 `APP1`/`APP13`/`COM`、PNG 的 `eXIf`/`tEXt`/`iTXt`、WebP 的 `EXIF`/`XMP`），绝不重新压缩像素。
* **物理销毁隐藏缩略图**：连同 JPEG `APP1/IFD1` 内嵌缩略图一并切碎，杜绝缩略图残余 GPS 坐标泄露。
* **零原生依赖**：`npm install` 秒装即用，Docker / n8n / Serverless 均无跨平台编译烦恼。

## 快速使用

```bash
npm install exif-strip-zero
```

```js
const fs = require('node:fs');
const { ExifRedactEngine } = require('exif-strip-zero');

const engine = ExifRedactEngine.getInstance();
const result = engine.stripMetadata(new Uint8Array(fs.readFileSync('photo.jpg')));
fs.writeFileSync('clean.jpg', result.strippedBytes);
```

## 免费浏览器在线版（零上传）

不想装命令行或节点？直接使用 **[Drop & Clean 照片 EXIF & GPS 抹除工具](https://dropcleandone.com/zh-CN/tools/strip-photo-gps/)**，100% 本地浏览器内存运行，0 字节出网。

## 开源协议

MIT © [BrandNew AI Studio](https://dropcleandone.com)
