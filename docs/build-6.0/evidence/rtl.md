# Arabic right-to-left check in the real app (Linux build machine, Electron, 1440×900)

Run: `npm run build`, start the app with `MUSE4AI_TEST=1` under xvfb, set `language` to `ar` then `en`, open
Studio, Queue, Batches, Library, Accounts, Settings and Guide, and read the page. Result: `rtl-app.json`.

- Arabic: `dir=rtl`, `lang=ar`, sidebar on the right (1164–1428 px), no horizontal overflow, no unknown class on any of the 7 screens.
- English: `dir=ltr`, sidebar on the left (12–276 px), no horizontal overflow on the same 7 screens.
- Screenshots of Settings, Studio and Guide in Arabic and Settings in English were inspected; they are not kept.
- Not checked here: Windows fonts, the Arabic installer pages and screens that need a signed-in account or jobs.
