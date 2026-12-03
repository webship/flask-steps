'use strict';

// The session cookie, read from the Set-Cookie header the app sent when it signed the account in: the browser reports
// a cookie with no SameSite attribute as "Lax", so its flags are read where the app wrote them.

const { Then } = require('@cucumber/cucumber');
const { failure } = require('webship-js/tests/step-definitions/webship');
const h = require('./flask-support');

function cookieOf(world) {
  const line = world.flaskSessionCookie;
  if (!line) {
    throw failure(world.page, `The web app has set no session cookie ("${h.settings(world).sessionCookie}") in this scenario.`, {
      hint: 'Sign in first (Given I am signed in to the web app as "…"); the cookie\'s name is worldParameters.flask.sessionCookie.',
    });
  }
  const attributes = line.split(';').slice(1).map((a) => a.trim());
  const flag = (name) => attributes.some((a) => a.toLowerCase() === name.toLowerCase());
  const sameSite = (attributes.find((a) => /^samesite=/i.test(a)) || '').split('=')[1] || null;
  return { attributes, flag, sameSite, shown: attributes.join('; ') };
}

/**
 * The session cookie the app set carries (or does not carry) a flag: HttpOnly (out of the page's scripts' reach) or
 * Secure (sent over HTTPS only).
 *
 * Example #1: Then the web app's session cookie should be HttpOnly
 * Example #2: And the web app's session cookie should not be Secure
 * Example #3: Then the web app's session cookie should be Secure
 * Example #4: But the web app's session cookie should not be HttpOnly
 * Example #5: And the web app's session cookie should be HttpOnly
 *
 */
Then(/^the web app's session cookie should (not )?be (HttpOnly|Secure)$/, function (not, flag) {
  const cookie = cookieOf(this);
  if (cookie.flag(flag) === !not) return;
  throw failure(this.page, `Expected the web app's session cookie ${not ? 'not ' : ''}to be ${flag}, but it ${cookie.flag(flag) ? 'is' : 'is not'}.`, {
    found: cookie.shown,
    hint: flag === 'Secure' ? 'SESSION_COOKIE_SECURE in the app\'s config sets it.' : 'SESSION_COOKIE_HTTPONLY in the app\'s config sets it (on by default).',
  });
});

/**
 * The session cookie the app set has a SameSite attribute of a value ("Lax", "Strict", "None"), or none at all
 * (Flask's default: the browser then treats it as Lax).
 *
 * Example #1: Then the web app's session cookie should have SameSite "Lax"
 * Example #2: Then the web app's session cookie should have no SameSite
 * Example #3: And the web app's session cookie should have SameSite "Strict"
 * Example #4: But the web app's session cookie should have no SameSite
 * Example #5: And the web app's session cookie should have SameSite "None"
 *
 */
Then(/^the web app's session cookie should have (?:SameSite "(Lax|Strict|None)"|no SameSite)$/, function (wanted) {
  const cookie = cookieOf(this);
  if ((cookie.sameSite || null) === (wanted || null) || (wanted && cookie.sameSite && wanted.toLowerCase() === cookie.sameSite.toLowerCase())) return;
  throw failure(this.page, `Expected the web app's session cookie to have ${wanted ? `SameSite "${wanted}"` : 'no SameSite'}, but it has ${cookie.sameSite ? `SameSite "${cookie.sameSite}"` : 'none'}.`, {
    found: cookie.shown,
    hint: 'SESSION_COOKIE_SAMESITE in the app\'s config sets it (None by default: no attribute).',
  });
});
