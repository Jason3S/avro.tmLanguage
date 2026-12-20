# avro.tmLanguage

Syntax highlighting for [Apache Avro™ IDL](https://avro.apache.org/docs/current/idl-language/) (`.avdl`), as a TextMate grammar.

![Avro IDL highlighted in VS Code](https://user-images.githubusercontent.com/3740137/35646792-9d50565a-06d0-11e8-9904-be64e0eb9954.png)

The grammar colors full `.avdl` files. It also colors fragments, such as a single `record` in a Markdown code block.

## Where it is used

- **VS Code:** install the [Avro extension](https://marketplace.visualstudio.com/items?itemName=streetsidesoftware.avro). It includes this grammar, along with snippets.
- **GitHub:** this grammar highlights `.avdl` files and Markdown code blocks marked `avdl`, through [Linguist](https://github.com/github-linguist/linguist).

To add Avro IDL to your own editor, extension, or website, use the npm package.

## Install

```sh
npm install avro.tmlanguage
```

The package contains two files:

| File                         | Purpose                                                                          |
| ---------------------------- | -------------------------------------------------------------------------------- |
| `avro.tmLanguage.json`       | TextMate grammar for Avro IDL, `.avdl`. The scope name is `source.avro`.         |
| `avro-avsc-json-schema.json` | [JSON Schema](https://json-schema.org/) for checking Avro schema files, `.avsc`. |

## Use the grammar

### In a VS Code extension

Copy `avro.tmLanguage.json` into your extension's `syntaxes` folder, then register it in the extension's `package.json`:

```json
{
  "contributes": {
    "languages": [
      {
        "id": "avro",
        "aliases": ["Avro"],
        "extensions": [".avdl"]
      }
    ],
    "grammars": [
      {
        "language": "avro",
        "scopeName": "source.avro",
        "path": "./syntaxes/avro.tmLanguage.json"
      }
    ]
  }
}
```

### With Shiki

[Shiki](https://shiki.style/) turns code into highlighted HTML:

```js
import { createHighlighter } from "shiki";
import avro from "avro.tmlanguage/avro.tmLanguage.json" with { type: "json" };

const highlighter = await createHighlighter({
  langs: [{ ...avro, name: "avro" }],
  themes: ["github-dark"],
});

const html = highlighter.codeToHtml("record User { string name; }", {
  lang: "avro",
  theme: "github-dark",
});
```

## Check `.avsc` files in VS Code

The JSON Schema reports mistakes in `.avsc` files as you type. With the npm package installed in your project, add this to `.vscode/settings.json`:

```json
{
  "files.associations": {
    "*.avsc": "json"
  },
  "json.schemas": [
    {
      "fileMatch": ["*.avsc"],
      "url": "./node_modules/avro.tmlanguage/avro-avsc-json-schema.json"
    }
  ]
}
```

## Contributing

Is something colored wrong? [Open an issue](https://github.com/Jason3S/avro.tmLanguage/issues) with a short piece of Avro IDL that shows the problem.

To change the grammar:

1. Run `npm install`.
2. Add an example to a `.avdl` file in [`samples/avdl`](https://github.com/Jason3S/avro.tmLanguage/tree/main/samples/avdl).
3. Edit `avro.tmLanguage.json`.
4. Run `npm run test:update`. It updates the `.caret` files, which record the scopes given to each part of the samples.
5. Check that the changes in the `.caret` files are what you expect, and commit them.

Run `npm test` to check that the grammar still matches the `.caret` files.

## License

[MIT](https://github.com/Jason3S/avro.tmLanguage/blob/main/LICENSE)
