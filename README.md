# flask-steps

<!-- links:start -->
**Links:** [npm](https://www.npmjs.com/package/@webship-js/flask-steps) · [GitHub](https://github.com/webship/flask-steps) · [Issues](https://github.com/webship/flask-steps/issues) · [Releases](https://github.com/webship/flask-steps/releases) · [Docs](https://webship.co/docs/webship-js/2.0.x/flask-step-definitions) · [Webship-js](https://webship.co/docs/webship-js/2.0.x)
<!-- links:end -->

<p align="center"><img src="https://raw.githubusercontent.com/webship/flask-steps/2.0.x/assets/logo.svg" alt="Flask logo" width="96"></p>

Cucumber step definitions for Flask web apps, for [webship-js](https://webship.co/docs/webship-js/2.0.x), a BDD browser
automation harness built on Playwright and Cucumber-js.

A Flask app signs its users up and in through its own forms and answers each with a new page: a redirect, or the same
form again with a flash message. It refuses with Werkzeug's own error pages, keeps who is signed in in a session cookie,
and often answers in JSON too. The steps do what a person does on those pages and read what a person reads, and wait
for the page that answers each form before they read anything, never for a fixed time:

- **accounts:** registered (or found there), signed in and out through the app's forms, a sign-in tried with a wrong
  password, the flash message the app shows, and who it says is signed in;
- **posts** (the official tutorial app's blog, by default; its pages are settings): written, edited and deleted (the
  browser's "Are you sure?" accepted), listed or not and by whom, and whether the account signed in may edit one;
- **refusals:** Werkzeug's pages ("404 Not Found", "403 Forbidden", "405 Method Not Allowed"), the explanation they
  give, a page that sends to the sign-in form, and no debugger shown to a visitor;
- **the session cookie:** HttpOnly, Secure and SameSite, read from the Set-Cookie header the app sent, not from the
  browser, which reports a cookie with no SameSite as "Lax";
- **JSON answers:** a refusal and its error, and a list counted, the requests sent by webship-js's own API steps.

No step phrase names the framework: a scenario reads `Given I am signed in to the web app as "tester"` and
`Then the web app should answer 404 "Not Found"`.

## Requirements

- Node.js 24 or newer.
- webship-js 2.0.20 or newer.
- A Flask app: Flask 3.1 and 2.3 are the two lines this pack is proven on, with the official tutorial app (Flaskr).
  The account, refusal, session and JSON steps fit any Flask app; the post steps fit an app whose pages are laid out
  as the tutorial's, or whose own are named in the settings.

## Install

```bash
npm install --save-dev webship-js @webship-js/flask-steps
```

List its step definitions in `cucumber.js`, after webship-js's own, and name the accounts in its world parameters,
their passwords from the environment:

```js
require: [
  'node_modules/webship-js/tests/step-definitions/**/*.js',
  'node_modules/@webship-js/flask-steps/tests/step-definitions/**/*.js',
  'tests/step-definitions/**/*.js',
],
worldParameters: {
  launchUrl: 'http://127.0.0.1:8000',
  users: {
    tester: { username: 'webship-tester', password: process.env.FLASK_TESTER_PASSWORD },
  },
  flask: {
    signIn: '/auth/login',
    register: '/auth/register',
  },
},
```

In the [Webship Workspace](https://webship.co/docs/webship-workspace/1.0.x) (container-based, DDEV by default), the [`@webship.co/workspace-flask`](https://webship.co/docs/webship-workspace/1.0.x/plugins/flask) plugin builds a site and wires this pack into its tests: see [its Install section](https://github.com/webship/workspace-flask#install).

## Quick start

```gherkin
Feature: The blog
  Background:
    Given the web app has the account "tester"
    And I am signed in to the web app as "tester"

  Scenario: Write a post, and delete it
    When I write the post "Webship test post" saying "Written by the step pack."
    Then the post "Webship test post" should be listed by "tester"
    When I delete the post "Webship test post"
    Then the post "Webship test post" should not be listed

  Scenario: A post that is not there
    When I go to "/999/update"
    Then the web app should answer 404 "Not Found"
    And the web app should explain "Post id 999 doesn't exist."
```

## From nothing to a green run

The demo is made from nothing at each run, for one line of Flask, in Python 3.13's official image (by its digest). The
official tutorial app, Flaskr, is fetched from pallets/flask's `examples/tutorial` at the line's tag: it is never copied
into this pack. This pack's `demo/` goes beside it: `app.py`, a factory that calls Flaskr's and registers the pack's own
JSON blueprint (`webship_api.py`: the posts as JSON, and refusals as JSON bodies of their own), so Flaskr's own code is
unchanged. The packages of `demo/packages.json` are installed at their exact versions, its database is made empty
(`flask init-db`), and gunicorn serves it as the container's main process, under an init, so a stop reaches it.

```bash
git clone https://github.com/webship/flask-steps.git && cd flask-steps
npm ci
npx playwright install chromium

# The passwords of the two accounts the suite registers (any you like).
export FLASK_TESTER_PASSWORD='choose-one' FLASK_OTHER_PASSWORD='choose-another'
bash .github/scripts/build-demo.sh 3.1.3      # Flask 3.1.3: http://127.0.0.1:8700

npx cucumber-js                               # the suite
npm run test:must-fail                        # the assertions that must fail, and fail with their message

bash .github/scripts/build-demo.sh 2.3.3      # Flask 2.3.3: http://127.0.0.1:8701; then LINE=2.3.3 for each run
bash .github/scripts/remove-demo.sh           # the containers and demo-app/
```

The suite leaves the demo as it found it, but for the two accounts it registers the first time. Run it twice and the
second run passes the same way, as it does in CI.

### What the suite tests

- accounts: signed in and out, a name already taken, a wrong password and a name the app does not know;
- posts: written, edited and deleted by their author; another author's post listed and not editable;
- refusals: a page the app does not have, a post that is not there, a delete opened as a page, a page that needs an
  account; no debugger;
- the session cookie's flags;
- the JSON blueprint: a post that is not there, writing without an account, and the posts counted.

## Settings

`worldParameters.flask` in `cucumber.js`. The defaults are the tutorial app's own:

| Setting | Default | What it is |
| --- | --- | --- |
| `signIn`, `register` | `/auth/login`, `/auth/register` | The addresses of the sign-in and register forms. |
| `fields` | `{ username: 'Username', password: 'Password' }` | The labels of their fields. |
| `signOut` | `Log Out` | The text of the sign-out link. |
| `flash` | `.flash` | The selector of a flash message. |
| `posts` | `{ index: '/', item: 'article.post', title: 'h1', new: 'New', edit: 'Edit', save: 'Save', delete: 'Delete', fields: { title: 'Title', body: 'Body' } }` | Where the app lists its posts, and the names of its links, buttons and fields. |
| `sessionCookie` | `session` | The name of the session cookie (Flask's `SESSION_COOKIE_NAME`). |
| `errorKey` | `error` | The property of a JSON refusal that says why. |

## Steps

20 step definitions; each has five examples in its JSDoc block.

### `flask-accounts.steps.js` (7)

- `Given the web app has the account "<account>"`: registered through the form when it is not there yet; a name
  taken counts as there.
- `When I register on the web app as "<account>"`
- `Given I am signed in to the web app as "<account>"`: the session's cookies cleared first.
- `When I try to sign in to the web app as "<user name>" with the password "<password>"`: a refusal to see.
- `When I sign out of the web app`
- `Then the web app should say "<message>"`: the flash message, as a whole.
- `Then I should be signed in to the web app as "<account>"` / `Then I should not be signed in to the web app`

### `flask-posts.steps.js` (5)

- `When I write the post "<title>" saying "<body>"`
- `When I edit the post "<title>" to "<new title>"`
- `When I delete the post "<title>"`: its confirm accepted.
- `Then the post "<title>" should be listed` (`by "<account>"`) / `should not be listed`
- `Then I should be able to edit the post "<title>"` / `should not be able to edit`

### `flask-errors.steps.js` (4)

- `Then the web app should answer <status> "<reason>"`: the HTTP status of the page loaded last, its title
  "<status> <reason>" and its h1.
- `Then the web app should explain "<text>"`
- `Then the web app should send me to its sign-in form`
- `Then the web app should show no debugger`

### `flask-session.steps.js` (2)

- `Then the web app's session cookie should be HttpOnly` / `Secure` (or `should not be`)
- `Then the web app's session cookie should have SameSite "<Lax|Strict|None>"` / `should have no SameSite`

### `flask-json.steps.js` (2)

- `Then the web app should have answered <status> with the error "<text>"`
- `Then the web app's answer should list <n> "<property>"`

## Users and roles

The accounts this suite signs in as, each with a real role of Flask (the build makes them with its own tools).

| User | Role in Flask | What they can do |
| --- | --- | --- |
| `tester` | user | Registers and signs in |
| `other` | user | Second account |

Roles as Flask documents them: https://flask.palletsprojects.com/en/stable/tutorial/

## The accounts

The demo starts with none: the suite registers `tester` and `other` itself (`Given the web app has the account "…"`),
their passwords from `FLASK_TESTER_PASSWORD` and `FLASK_OTHER_PASSWORD`. CI makes them for each run and masks them;
they are never in the code or on a command line. A failure says the account and the app's message, never a password.

## What a run leaves behind

The two accounts, registered by the first run. Every post a scenario writes, it deletes; the must-fail scenarios only
read, or are refused.

## The console

The suite runs in webship-js's `fail` mode. A page loaded with a 4xx logs it as an error, so the suite lets through
exactly the refusals its scenarios load on purpose, by status and address (`IGNORED` in `cucumber.js`), and the
favicon the tutorial app does not ship (a 404 on a first load).

## Phrases shared with other packs

None. Every phrase says "the web app", "the post" or "the web app's session cookie". Checked before the release against
the 71 published packs and the Superset pack: no example or feature step of this pack matches another pack's
definition, and no step of theirs matches one of this pack's.

## Findings

From the reading, the exploration and the runs on both lines:

1. **A form's answer is a new page:** a check right after the click reads the old page. The steps wait for the page
   that answers it.
2. **The tutorial app's flash messages** are `div.flash` with no role a screen reader announces.
3. **Werkzeug's refusal pages** read the same on Flask 3.1 (Werkzeug 3.1.3) and 2.3 (Werkzeug 2.3.8): a title
   "<status> <reason>", an h1, a paragraph.
4. **The session cookie** is HttpOnly, with no SameSite attribute and not Secure (Flask's defaults). The browser
   reports it as SameSite "Lax", so the steps read the Set-Cookie header.
5. **The delete asks the browser's `confirm()`,** which stops the click unless it is accepted.
6. **The tutorial app has no favicon:** a 404 in the console on a first load.
7. **Measured** (Python 3.13's image, gunicorn 23.0.0, two workers): the packages and the database in about 12 s;
   answering 15 s (3.1.3) and 20 s (2.3.3) after a cold start of the trial, under 1 s after a build; 80 MiB (3.1.3) and
   86 MiB (2.3.3); a stop in 0.3 s, exit 0 ("Handling signal: term" … "Shutting down: Master"); the suite in 12 s.

## Flask's own tutorial and this pack

The steps and the demo's blueprint are this pack's own code. The tutorial app (pallets/flask `examples/tutorial`,
BSD-3-Clause) is fetched at each build and run as it is; its pages were read for their shapes.

## Testing this package

```bash
npm run test:examples   # every example of every step matches its own definition only; every feature step one
npm run test:paths      # a feature or a scenario named on the command line runs alone
npx cucumber-js --dry-run
```

CI, for each line (3.1.3 and 2.3.3), builds the demo from nothing and runs the suite twice and then the must-fail
assertions.

## Sponsor

Webship-js, its step packs, Webship Workspace and its plugins are free and open source. If they help your team, please [sponsor Webship](https://webship.co/sponsor). Sponsorship keeps them working with every new release of the platforms they test.

## License

MIT

## Logo

The logo is Simple Icons' Flask icon (`icons/flask.svg` of simple-icons 16.37.0, CC0-1.0), in the colour the set lists
for the brand (`#3BABC3`); its path is unmodified. It names the framework the pack tests. Flask and its mark are the
Pallets project's. It is not covered by this package's licence.
