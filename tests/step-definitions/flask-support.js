'use strict';

// Shared helpers for the step files of this pack.
//
// Not a step file: it registers no step definitions (only a Before hook that watches the pages a scenario loads). It
// holds what the steps share, and what a project can require for steps of its own: the settings
// (worldParameters.flask), the accounts of worldParameters.users, a form sent and its page waited for, the flash
// messages, Werkzeug's error pages, the session cookie as the app sets it, and the last JSON answer.
//
// A Flask app answers a form with a new page (a redirect, or the same form again with a flash message), so a step that
// sends a form waits for the page that answers it before it reads anything: a check right after the click reads the
// old page. Its refusals are Werkzeug's own pages: their title is the status and its reason ("404 Not Found"), their
// h1 the reason, their paragraph the explanation. Its session cookie's flags are read from the Set-Cookie header the
// app sent, since the browser reports a cookie with no SameSite as "Lax".

const { Before } = require('@cucumber/cucumber');
const webship = require('webship-js/tests/step-definitions/webship');
const api = require('webship-js/tests/step-definitions/api.steps');

const { friendly, failure, gotoUrl, excerpt } = webship;

// The budgets of the waits (milliseconds): each is a ceiling, not a pause.
const WAIT = { page: 20000 };

/**
 * The settings of the pack, `worldParameters.flask` in cucumber.js, with their defaults (those of the official
 * tutorial app, Flaskr):
 * - `signIn`, `register`: the addresses of the sign-in and register forms (`/auth/login`, `/auth/register`);
 * - `fields`: the labels of their fields (`{ username: 'Username', password: 'Password' }`);
 * - `signOut`: the text of the sign-out link (`Log Out`);
 * - `flash`: the selector of a flash message (`.flash`);
 * - `posts`: where the app lists its posts and how (`index`, `item`, `title`, the links `new` and `edit`, the form's
 *   `fields`, its buttons `save` and `delete`);
 * - `sessionCookie`: the name of the session cookie (`session`, Flask's SESSION_COOKIE_NAME);
 * - `errorKey`: the property of a JSON refusal that says why (`error`).
 */
function settings(world) {
  const own = (world.parameters && world.parameters.flask) || {};
  const posts = own.posts || {};
  return {
    signIn: own.signIn || '/auth/login',
    register: own.register || '/auth/register',
    fields: { username: 'Username', password: 'Password', ...(own.fields || {}) },
    signOut: own.signOut || 'Log Out',
    flash: own.flash || '.flash',
    posts: {
      index: '/', item: 'article.post', title: 'h1', new: 'New', edit: 'Edit', save: 'Save', delete: 'Delete',
      ...posts,
      fields: { title: 'Title', body: 'Body', ...(posts.fields || {}) },
    },
    sessionCookie: own.sessionCookie || 'session',
    errorKey: own.errorKey || 'error',
  };
}

/** The app's address, the launch URL of cucumber.js, without a trailing slash. */
function base(world) {
  const url = (world.parameters && world.parameters.launchUrl) || world.launchUrl || '';
  if (!url) {
    throw friendly({ message: 'No launch URL is set, so the web app has no address.', hint: 'Set worldParameters.launchUrl in cucumber.js, or LAUNCH_URL in the environment.' });
  }
  return String(url).replace(/\/+$/, '');
}

/** A path of the app as a whole address; a whole address as written. */
function absolute(world, where) {
  const text = String(where || '');
  if (/^https?:\/\//i.test(text)) return text;
  return `${base(world)}/${text.replace(/^\/+/, '')}`;
}

/** An account of the users registry in cucumber.js (`worldParameters.users`), by the name a scenario gives it. */
function user(world, handle) {
  const users = (world.parameters && world.parameters.users) || {};
  const entry = users[handle];
  const variable = `FLASK_${String(handle).toUpperCase().replace(/[^A-Z0-9]+/g, '_')}_PASSWORD`;
  if (!entry) {
    throw friendly({
      message: `The account "${handle}" is not in worldParameters.users. Known accounts: ${Object.keys(users).join(', ') || '(none)'}.`,
      hint: `Add it in cucumber.js: users: { ${handle}: { username: '…', password: process.env.${variable} } }.`,
    });
  }
  if (!entry.username || !entry.password) {
    throw friendly({
      message: `The account "${handle}" has no ${entry.username ? 'password' : 'user name'} in worldParameters.users.`,
      hint: `Set worldParameters.users.${handle}.username and .password in cucumber.js, the password from the environment (${variable}).`,
    });
  }
  return { handle, username: String(entry.username), password: String(entry.password) };
}

function normal(text) {
  return String(text === undefined || text === null ? '' : text).replace(/\s+/g, ' ').trim().toLowerCase();
}

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A field of a form by its label, as a whole. */
function field(page, label) {
  return page.getByLabel(label, { exact: true });
}

/** The submit of a form: its button or its <input type=submit>, by its text (or its value). */
function submit(scope, text) {
  const whole = new RegExp(`^\\s*${escapeRegex(text)}\\s*$`, 'i');
  return scope.getByRole('button', { name: whole }).first();
}

/** Click and wait for the page that answers it: a form's answer is always a new page. */
async function sendAndWait(page, clickable) {
  await Promise.all([page.waitForEvent('load', { timeout: WAIT.page }), clickable.click()]);
}

/** The flash messages the page shows. */
async function flashes(world) {
  return world.page.locator(settings(world).flash).allInnerTexts().catch(() => []);
}

// The pages a scenario loads and the session cookie the app sets, kept for the steps that read them.
Before(function () {
  this.flaskPage = null;
  this.flaskSessionCookie = null;
  const page = this.page;
  if (!page) return;
  const name = settings(this).sessionCookie;
  page.on('response', async (r) => {
    try {
      if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) this.flaskPage = { status: r.status(), url: r.url() };
      const headers = await r.headersArray();
      for (const h of headers) {
        if (h.name.toLowerCase() === 'set-cookie' && h.value.split(/\n/).some((v) => v.startsWith(`${name}=`))) {
          const line = h.value.split(/\n/).find((v) => v.startsWith(`${name}=`));
          if (!/^[^=]+=;|Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(line)) this.flaskSessionCookie = line;
        }
      }
    } catch (e) { /* the page is gone */ }
  });
});

/** Sign an account in through the app's form, after signing out whoever is signed in; fails with the flash message. */
async function signIn(world, handle) {
  const who = user(world, handle);
  const own = settings(world);
  const page = world.page;
  await world.page.context().clearCookies();
  await gotoUrl(page, absolute(world, own.signIn));
  await field(page, own.fields.username).fill(who.username);
  await field(page, own.fields.password).fill(who.password);
  await sendAndWait(page, submit(page, 'Log In').or(page.locator('form input[type=submit], form button[type=submit]').first()).first());
  if (new URL(page.url()).pathname === new URL(absolute(world, own.signIn)).pathname) {
    const said = await flashes(world);
    throw failure(page, `The web app did not sign "${handle}" (${who.username}) in${said.length ? `: it says "${said.join('", "')}"` : ''}.`, {
      hint: `Check worldParameters.users.${handle} in cucumber.js (its password from the environment), and that the account is there: Given the web app has the account "${handle}"`,
    });
  }
}

/** Register an account through the app's form; returns the flash messages its answer shows. */
async function register(world, handle) {
  const who = user(world, handle);
  const own = settings(world);
  const page = world.page;
  await gotoUrl(page, absolute(world, own.register));
  await field(page, own.fields.username).fill(who.username);
  await field(page, own.fields.password).fill(who.password);
  await sendAndWait(page, page.locator('form input[type=submit], form button[type=submit]').first());
  return flashes(world);
}

/** The posts the index lists: { title, about, editable }. */
async function listedPosts(world) {
  const own = settings(world).posts;
  const page = world.page;
  await gotoUrl(page, absolute(world, own.index));
  return page.locator(own.item).evaluateAll((items, [title, edit]) => items.map((item) => ({
    title: ((item.querySelector(title) || {}).innerText || '').trim(),
    about: (item.innerText || '').replace(/\s+/g, ' ').trim(),
    editable: [...item.querySelectorAll('a')].some((a) => a.innerText.trim() === edit),
  })), [own.title, own.edit]);
}

/** The post of a title on the index, as a locator (the first one). */
function postOf(world, title) {
  const own = settings(world).posts;
  return world.page.locator(own.item).filter({ has: world.page.locator(own.title).filter({ hasText: new RegExp(`^\\s*${escapeRegex(title)}\\s*$`) }) }).first();
}

/** The answer webship-js's API steps got last in the scenario. */
function lastAnswer(page) {
  const answer = typeof api.getApiResponse === 'function' ? api.getApiResponse() : null;
  if (!answer) {
    throw failure(page, 'There is no answer of the web app to read: no request was sent in this scenario.', {
      hint: 'Send one first with webship-js\'s API steps: Given the API base URL is "/", then When I send a GET request to "/api/posts".',
    });
  }
  return answer;
}

/** "GET /api/posts", the request an answer is for. */
function requestLine(answer) {
  const config = (answer && answer.config) || {};
  let where = config.url || '';
  try { const u = new URL(where); where = `${u.pathname}${u.search}`; } catch (e) { /* as it is */ }
  return `${String(config.method || '').toUpperCase()} ${where}`;
}

module.exports = {
  WAIT, settings, base, absolute, user, normal, escapeRegex, field, submit, sendAndWait, flashes,
  signIn, register, listedPosts, postOf, lastAnswer, requestLine, excerpt,
};
