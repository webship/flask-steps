'use strict';

// Posts: written, edited and deleted through the app's own pages (the official tutorial app's blog, by default), and
// read on its index: listed, by whom, and whether the account signed in may edit it.

const { When, Then } = require('@cucumber/cucumber');
const { failure, gotoUrl } = require('webship-js/tests/step-definitions/webship');
const h = require('./flask-support');

async function openEdit(world, title) {
  const own = h.settings(world).posts;
  await gotoUrl(world.page, h.absolute(world, own.index));
  const post = h.postOf(world, title);
  if (!(await post.count())) {
    const titles = (await h.listedPosts(world)).map((p) => `"${p.title}"`);
    throw failure(world.page, `The web app lists no post "${title}".`, { found: titles.join(', ') || 'no post', hint: 'Name the post by its title, as a whole.' });
  }
  const edit = post.getByRole('link', { name: own.edit, exact: true });
  if (!(await edit.count())) {
    throw failure(world.page, `The post "${title}" has no "${own.edit}" link: the account signed in is not its author.`, { hint: 'Sign in as its author first.' });
  }
  await h.sendAndWait(world.page, edit);
}

/**
 * Write a post: the index's "New" link, its Title and Body, then the form's submit; waits for the app's answer.
 *
 * Example #1: When I write the post "Webship test post" saying "Written by the step pack."
 * Example #2: When we write the post "Hello" saying "A first post."
 * Example #3: And I write the post "Webship test post" saying ""
 * Example #4: Given I write the post "Release notes" saying "What changed."
 * Example #5: And we write the post "Webship test post" saying "Again."
 *
 */
When(/^(?:I|we) write the post "([^"]*)" saying "([^"]*)"$/, async function (title, body) {
  const own = h.settings(this).posts;
  const page = this.page;
  await gotoUrl(page, h.absolute(this, own.index));
  const create = page.getByRole('link', { name: own.new, exact: true });
  if (!(await create.count())) throw failure(page, `The web app's index has no "${own.new}" link: no account is signed in.`, { hint: 'Sign in first: Given I am signed in to the web app as "…"' });
  await h.sendAndWait(page, create.first());
  await h.field(page, own.fields.title).fill(title);
  await h.field(page, own.fields.body).fill(body);
  // A required field the browser refuses sends nothing: then there is no new page to wait for.
  const valid = await page.locator('form').first().evaluate((f) => f.checkValidity()).catch(() => true);
  const send = page.locator('form input[type=submit], form button[type=submit]').first();
  if (valid) await h.sendAndWait(page, send); else await send.click();
});

/**
 * Edit a post's title: its "Edit" link on the index (the author's only), the new title, then "Save".
 *
 * Example #1: When I edit the post "Webship test post" to "Webship test post, edited"
 * Example #2: When we edit the post "Hello" to "Hello again"
 * Example #3: And I edit the post "Webship test post" to "Renamed"
 * Example #4: Given I edit the post "Release notes" to "Release notes 2"
 * Example #5: And we edit the post "Renamed" to "Webship test post"
 *
 */
When(/^(?:I|we) edit the post "([^"]+)" to "([^"]+)"$/, async function (title, renamed) {
  const own = h.settings(this).posts;
  await openEdit(this, title);
  await h.field(this.page, own.fields.title).fill(renamed);
  await h.sendAndWait(this.page, this.page.getByRole('button', { name: own.save, exact: true }));
});

/**
 * Delete a post: its "Edit" link, then "Delete", the browser's confirm ("Are you sure?") accepted; waits for the app's
 * answer.
 *
 * Example #1: When I delete the post "Webship test post"
 * Example #2: When we delete the post "Hello"
 * Example #3: And I delete the post "Webship test post, edited"
 * Example #4: Then I delete the post "Release notes"
 * Example #5: And we delete the post "Renamed"
 *
 */
When(/^(?:I|we) delete the post "([^"]+)"$/, async function (title) {
  const own = h.settings(this).posts;
  await openEdit(this, title);
  const page = this.page;
  const accept = (dialog) => dialog.accept().catch(() => {});
  page.once('dialog', accept);
  try {
    await h.sendAndWait(page, page.getByRole('button', { name: own.delete, exact: true }));
  } finally {
    page.off('dialog', accept);
  }
});

/**
 * The index lists (or does not list) a post by its title, as a whole; with "by", by that account.
 *
 * Example #1: Then the post "Webship test post" should be listed
 * Example #2: Then the post "Webship test post" should be listed by "tester"
 * Example #3: And the post "Webship test post, edited" should not be listed
 * Example #4: But the post "Hello" should not be listed
 * Example #5: And the post "Hello" should be listed by "other"
 *
 */
Then(/^the post "([^"]+)" should (not )?be listed(?: by "([^"]+)")?$/, async function (title, not, handle) {
  const posts = (await h.listedPosts(this)).filter((p) => p.title === title);
  const byWho = handle ? h.user(this, handle).username : null;
  const found = byWho ? posts.filter((p) => new RegExp(`\\bby ${h.escapeRegex(byWho)}\\b`).test(p.about)) : posts;
  if (Boolean(found.length) === !not) return;
  throw failure(this.page, `Expected the web app ${not ? 'not ' : ''}to list the post "${title}"${byWho ? ` by ${byWho}` : ''}, but it ${found.length ? 'does' : 'does not'}.`, {
    found: posts.length ? posts.map((p) => `"${p.about}"`).join(', ') : undefined,
    hint: not ? `Delete it first: When I delete the post "${title}"` : 'Name the post by its title, as a whole.',
  });
});

/**
 * The account signed in may (or may not) edit a post: its "Edit" link on the index, which the app shows its author
 * only.
 *
 * Example #1: Then I should be able to edit the post "Webship test post"
 * Example #2: Then I should not be able to edit the post "Webship test post"
 * Example #3: And we should be able to edit the post "Hello"
 * Example #4: But we should not be able to edit the post "Hello"
 * Example #5: And I should not be able to edit the post "Release notes"
 *
 */
Then(/^(?:I|we) should (not )?be able to edit the post "([^"]+)"$/, async function (not, title) {
  const posts = (await h.listedPosts(this)).filter((p) => p.title === title);
  if (!posts.length) throw failure(this.page, `The web app lists no post "${title}".`, { hint: 'Name the post by its title, as a whole.' });
  const editable = posts.some((p) => p.editable);
  if (editable === !not) return;
  throw failure(this.page, `Expected ${not ? 'not ' : ''}to be able to edit the post "${title}", but its "${h.settings(this).posts.edit}" link is ${editable ? 'there' : 'not there'}.`, {
    hint: 'The app shows the link to the post\'s author only.',
  });
});
