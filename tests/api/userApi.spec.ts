import { env } from '../../config/env';
import { expect, requireConfig, test } from '../../src/fixtures/fixtures';
import { REQUIRED_USER_FIELDS, type GitHubUser } from '../../src/models/GitHubModels';
import { ApiUtil } from '../../src/utils/ApiUtil';
import apiData from '../../testdata/apiData.json';

test.describe('API Scenario 1 - Get authenticated user', { tag: ['@api'] }, () => {
  test('GET /user returns the token owner with all required fields', { tag: ['@smoke'] }, async ({ userService }) => {
    requireConfig('GITHUB_USER_ID');

    const response = await userService.getAuthenticatedUser();

    await ApiUtil.expectStatus(response, 200);
    expect(response.ok(), 'response success').toBeTruthy();
    ApiUtil.expectJsonContentType(response);

    const user = (await response.json()) as GitHubUser;
    ApiUtil.expectRequiredFields(user, REQUIRED_USER_FIELDS, 'GET /user');
    expect(user.login.toLowerCase(), 'login').toBe(env.username.toLowerCase());
    expect(Number.isInteger(user.id) && user.id > 0, 'user id is a positive integer').toBeTruthy();
    expect(user.html_url).toBe(`${env.uiBaseUrl}/${user.login}`);
    expect(user.type).toBe('User');
  });

  test('authenticated user id correlates with the public /users/{login} profile', async ({
    userService,
    anonymousUserService,
  }) => {
    // Correlation: a value captured from response 1 drives request 2.
    const me = (await (await userService.getAuthenticatedUser()).json()) as GitHubUser;

    const publicResponse = await anonymousUserService.getUser(me.login);
    await ApiUtil.expectStatus(publicResponse, 200);
    const publicProfile = (await publicResponse.json()) as GitHubUser;

    expect(publicProfile.id, 'same id from both endpoints').toBe(me.id);
    expect(publicProfile.login).toBe(me.login);
  });
});

test.describe('API - Public user', { tag: ['@api'] }, () => {
  test('GET /users/{username} returns a stable public user without authentication', async ({ anonymousUserService }) => {
    const { username, expectedId, expectedType } = apiData.publicUser;

    const response = await anonymousUserService.getUser(username);

    await ApiUtil.expectStatus(response, 200);
    ApiUtil.expectJsonContentType(response);
    const user = (await response.json()) as GitHubUser;
    ApiUtil.expectRequiredFields(user, REQUIRED_USER_FIELDS, 'GET /users/{username}');
    expect(user.login).toBe(username);
    expect(user.id).toBe(expectedId);
    expect(user.type).toBe(expectedType);
  });
});
