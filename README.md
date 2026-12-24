# SunShine

A private scrapbook of the movies, songs and games that shaped you, kept on a timeline you can look back on.

## What it can do now

- Add, edit, and delete memories about movies, songs, and games.
- Put each memory on a timeline by year. Month and day are optional.
- Add an optional rating from 1 to 5 and a note about why it mattered.
- Search memory titles and notes, or filter by type.

## What you need

- Node.js 22 or newer.

## Start SunShine

Open PowerShell in the SunShine project folder. The first time, install the project packages:

```powershell
npm ci
```

Build the app the first time and after updates:

```powershell
npm run build
```

Start it:

```powershell
npm start
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000) in your browser. To stop SunShine, go back to PowerShell and press Ctrl+C.

If port 3000 is busy, start SunShine on port 3001:

```powershell
npm start -- -p 3001
```

Then open [http://127.0.0.1:3001](http://127.0.0.1:3001).

## Where memories are saved

SunShine saves memories in `SunShineData` inside your home folder. The database file is `sunshine.db` inside that folder. This data folder is separate from the project and is not part of GitHub.

To back up your memories, stop SunShine first, then copy the whole `SunShineData` folder.

To use a different folder, set `SUNSHINE_DATA_DIR` in PowerShell before starting SunShine. For example:

```powershell
$env:SUNSHINE_DATA_DIR = "D:\MySunShineData"
npm start
```

## Privacy

There is no login. SunShine opens only on this computer. Anyone who can use your computer account can see your memories.

## For developers

Run the app in development mode with:

```powershell
npm run dev
```

Run the tests with:

```powershell
npm test
```

Check TypeScript types with:

```powershell
npm run typecheck
```

The main folders are:

- `app` — pages, styles, and API routes.
- `components` — the scrapbook, memory cards, and forms.
- `lib` — memory types, validation, and database code.
- `tests` — automated tests.

The `.npmrc` file skips install scripts on purpose. This means you do not need Visual Studio to install the packages.

`npm run dev` uses the same real data folder as the normal start command. Set `SUNSHINE_DATA_DIR` first if you want development data kept in another folder.

## Ideas for later (not built)

These are ideas only and are not available yet:

- Spreadsheet import
- Cover pictures
- On This Day
- A yearly recap
- Memory Threads
- Login for other people
