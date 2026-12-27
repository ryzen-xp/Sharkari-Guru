# Local fonts

These variable fonts come from the [Google Fonts repository](https://github.com/google/fonts):

- `Inter-Variable.ttf`: `ofl/inter/Inter[opsz,wght].ttf`
- `NotoSansDevanagari-Variable.ttf`: `ofl/notosansdevanagari/NotoSansDevanagari[wdth,wght].ttf`

Both are distributed under the SIL Open Font License; their license files are
included here. Keep the licenses when updating the fonts.

`lib/fonts.ts` loads these files with `next/font/local` so development and
production builds do not fetch Google Fonts or parse its remote font URLs.

The `.woff2` files are compressed from the matching variable TTF files with FontTools/Brotli. The app serves WOFF2; original TTFs and licenses remain here for regeneration. Devanagari is loaded when needed instead of preloaded on English pages.
