import { EditorView, basicSetup } from "codemirror";
import { EditorState } from "@codemirror/state";
import { StreamLanguage } from "@codemirror/language";
import { oneDark } from "@codemirror/theme-one-dark";

import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { json } from "@codemirror/lang-json";
import { markdown } from "@codemirror/lang-markdown";
import { xml } from "@codemirror/lang-xml";
import { yaml } from "@codemirror/lang-yaml";
import { sql } from "@codemirror/lang-sql";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { rust } from "@codemirror/lang-rust";
import { php } from "@codemirror/lang-php";
import { go } from "@codemirror/lang-go";
import { less } from "@codemirror/lang-less";
import { sass } from "@codemirror/lang-sass";
import { vue } from "@codemirror/lang-vue";
import { wast } from "@codemirror/lang-wast";

import { shell } from "@codemirror/legacy-modes/mode/shell";
import { powerShell } from "@codemirror/legacy-modes/mode/powershell";
import { dockerFile } from "@codemirror/legacy-modes/mode/dockerfile";
import { nginx } from "@codemirror/legacy-modes/mode/nginx";
import { cmake } from "@codemirror/legacy-modes/mode/cmake";
import { toml } from "@codemirror/legacy-modes/mode/toml";
import { properties } from "@codemirror/legacy-modes/mode/properties";
import { protobuf } from "@codemirror/legacy-modes/mode/protobuf";
import { diff } from "@codemirror/legacy-modes/mode/diff";
import { stex } from "@codemirror/legacy-modes/mode/stex";
import { c, csharp, kotlin, scala, dart, objectiveC } from "@codemirror/legacy-modes/mode/clike";
import { groovy } from "@codemirror/legacy-modes/mode/groovy";
import { ruby } from "@codemirror/legacy-modes/mode/ruby";
import { perl } from "@codemirror/legacy-modes/mode/perl";
import { lua } from "@codemirror/legacy-modes/mode/lua";
import { swift } from "@codemirror/legacy-modes/mode/swift";
import { r } from "@codemirror/legacy-modes/mode/r";
import { julia } from "@codemirror/legacy-modes/mode/julia";
import { haskell } from "@codemirror/legacy-modes/mode/haskell";
import { oCaml, fSharp } from "@codemirror/legacy-modes/mode/mllike";
import { erlang } from "@codemirror/legacy-modes/mode/erlang";
import { clojure } from "@codemirror/legacy-modes/mode/clojure";
import { commonLisp } from "@codemirror/legacy-modes/mode/commonlisp";
import { scheme } from "@codemirror/legacy-modes/mode/scheme";
import { coffeeScript } from "@codemirror/legacy-modes/mode/coffeescript";
import { vb } from "@codemirror/legacy-modes/mode/vb";

const S = (mode) => () => StreamLanguage.define(mode);

const langs = {
  js: () => javascript(),
  jsx: () => javascript({ jsx: true }),
  ts: () => javascript({ typescript: true }),
  tsx: () => javascript({ jsx: true, typescript: true }),
  python: () => python(), html: () => html(), css: () => css(), json: () => json(),
  markdown: () => markdown(), xml: () => xml(), yaml: () => yaml(), sql: () => sql(),
  java: () => java(), cpp: () => cpp(), rust: () => rust(), php: () => php(),
  go: () => go(), less: () => less(), sass: () => sass(), vue: () => vue(), wast: () => wast(),
  shell: S(shell), powershell: S(powerShell), dockerfile: S(dockerFile), nginx: S(nginx),
  cmake: S(cmake), toml: S(toml), properties: S(properties), protobuf: S(protobuf),
  diff: S(diff), latex: S(stex),
  c: S(c), csharp: S(csharp), kotlin: S(kotlin), scala: S(scala), dart: S(dart), objc: S(objectiveC),
  groovy: S(groovy), ruby: S(ruby), perl: S(perl), lua: S(lua), swift: S(swift), r: S(r),
  julia: S(julia), haskell: S(haskell), ocaml: S(oCaml), fsharp: S(fSharp), erlang: S(erlang),
  clojure: S(clojure), lisp: S(commonLisp), scheme: S(scheme), coffeescript: S(coffeeScript), vb: S(vb)
};

window.CM6 = { EditorView, basicSetup, EditorState, javascript, python, html, css, json, oneDark, langs };
