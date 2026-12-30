import {test, expect} from '@playwright/test';
import {buildPost} from '../data/testData';
import {ResourceClient} from '../api-client/Resource.client';

const missingId = 9999;

// The API accepts these requests although it should reject them.
const wronglyAccepted = [
    { name: 'POST with an empty body', status: 400, send: (posts) => posts.create({}) },
    { name: 'POST with wrong data types', status: 400, send: (posts) => posts.create({ title: 123, body: null, userId: 'x' }) },
    { name: 'POST with broken JSON', status: 400, send: (posts) => posts.create(Buffer.from('{"title":'), { 'Content-Type': 'application/json' }) },
    { name: 'POST with plain text', status: 415, send: (posts) => posts.create('Hello', { 'Content-Type': 'text/plain' }) },
    { name: 'PATCH of a missing post', status: 404, send: (posts) => posts.update(missingId, { title: 'Hello' }) },
    { name: 'DELETE of a missing post', status: 404, send: (posts) => posts.remove(missingId) },
    { name: 'GET with a negative _limit', status: 400, send: (posts) => posts.list({ _limit: -1 }) },
];

test.describe('API: invalid requests', { tag: '@negative' }, () => {
    test('PUT of a missing post returns 404', async({request}) => {
        const response = await new ResourceClient(request, 'posts').replace(missingId, buildPost());
        expect(response.status()).toBe(404);
    })

    // Known faults of the API. Each test describes the correct behaviour and is expected to fail.
    // If the API is fixed, Playwright reports the test, and test.fail() can become test().
    for (const { name, status, send } of wronglyAccepted) {
        test.fail(`${name} returns ${status}`, async({request}) => {
            const response = await send(new ResourceClient(request, 'posts'));
            expect(response.status()).toBe(status);
        })
    }

    test.fail('PATCH cannot change the id of a post', async({request}) => {
        const response = await new ResourceClient(request, 'posts').update(1, { id: 77 });
        expect(await response.json()).not.toHaveProperty('id', 77);
    })
})
