#!/usr/bin/env bash
# Kullanım: bu klasörde ./build.sh  (Node.js + internet gerekir)
set -e
npm init -y >/dev/null 2>&1 || true
npm i codemirror @codemirror/state @codemirror/language @codemirror/theme-one-dark \
  @codemirror/lang-javascript @codemirror/lang-python @codemirror/lang-html @codemirror/lang-css \
  @codemirror/lang-json @codemirror/lang-markdown @codemirror/lang-xml @codemirror/lang-yaml \
  @codemirror/lang-sql @codemirror/lang-java @codemirror/lang-cpp @codemirror/lang-rust \
  @codemirror/lang-php @codemirror/lang-go @codemirror/lang-less @codemirror/lang-sass \
  @codemirror/lang-vue @codemirror/lang-wast @codemirror/legacy-modes esbuild
npx esbuild entry.js --bundle --minify --format=iife --target=es2019 \
  --outfile=../js/vendor/codemirror-bundle.js
ls -l ../js/vendor/codemirror-bundle.js
