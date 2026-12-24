# Youth Perspectives on Gender Equality

An interactive research website presenting an independent, student-led survey on how young people in Morocco experience and perceive gender equality. The survey was anonymous, multilingual (English, French and Arabic) and distributed through social media. It received 162 responses.

The site is plain HTML, CSS and JavaScript. It has no build step, no backend and no dependencies apart from Google Fonts.

## Structure

```
index.html            page content and section structure
styles.css            visual design (dark purple / near-black / off-white)
script.js             every statistic, chart, the data explorer and the voices section
data/survey-data.js   anonymised data, loaded by the page (works offline too)
data/survey-data.json same data, offered as a download
assets/favicon.svg
```

Every number on the page is computed in `script.js` from `data/survey-data.js` when the page loads. No figure is typed into the HTML by hand.

## Run locally

Open `index.html` in a browser, or start a local server from this folder:

```
python -m http.server 8000
```

Then visit http://localhost:8000.

## Publish on GitHub Pages (free)

1. Create a new public repository on GitHub, for example `youth-gender-equality`.
2. Upload the **contents of this folder** (`index.html`, `styles.css`, `script.js`, `data/`, `assets/`, `README.md`) to the root of the repository. You can drag and drop them on github.com via *Add file → Upload files*, or run:
   ```
   git init
   git add .
   git commit -m "Publish survey website"
   git branch -M main
   git remote add origin https://github.com/<your-username>/youth-gender-equality.git
   git push -u origin main
   ```
3. In the repository, go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, select `main` and `/ (root)`, then click Save.
4. After a minute or two the site is live at `https://<your-username>.github.io/youth-gender-equality/`.

**Do not upload the raw Excel files or the `tools/` folder.** They contain timestamps and free-text answers, which must stay private.

## Data and privacy

- The public data contains closed-question answers only: no timestamps, no free text and no contact details. Rows are shuffled.
- Rows carry only gender and a two-level age group. Region, type of place, occupation and survey language are published as totals only.
- Rare gender answers are left blank in the rows, and the body-judgement question is a separate, unlinked list.
- The explorer hides results for selections of fewer than 5 respondents.
- Excerpts in the Voices section were hand-selected and shortened, and are not linked to any demographic row.

## Rebuilding the data

The build script lives outside this folder (`../tools/build_data.py`). It reads the raw exports, maps the three language versions to common categories, checks that every excerpt appears verbatim in the raw responses, and writes `data/survey-data.js` and `data/survey-data.json`.
