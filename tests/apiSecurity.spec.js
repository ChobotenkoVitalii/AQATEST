import {test, expect} from '@playwright/test';
import {buildPost} from '../data/testData';
import {ResourceClient} from '../api-client/Resource.client';

test.describe('API: security', { tag: '@security' }, () => {
    test('HTML in a post is returned as JSON, so a browser does not run it', async({request}) => {
        const newPost = buildPost({ title: '<script>alert(1)</script>' });
        const response = await new ResourceClient(request, 'posts').create(newPost);
        expect(response.status()).toBe(201);
        expect(response.headers()['content-type']).toContain('application/json');
        expect(response.headers()['x-content-type-options']).toBe('nosniff');
        expect((await response.json()).title).toBe(newPost.title);
    })

    // Known faults of the API. Each test describes the correct behaviour and is expected to fail.
    // If the API is fixed, Playwright reports the test, and test.fail() can become test().
    test.fail('An error does not show server file paths', async({request}) => {
        const response = await new ResourceClient(request, 'posts')
            .create(Buffer.from('{"title":'), { 'Content-Type': 'application/json' });
        expect(await response.text()).not.toContain('node_modules');
    })

    test.fail('Another website cannot send requests with credentials', async({request}) => {
        const origin = 'https://attacker.example';
        const response = await request.get('/posts/1', { headers: { Origin: origin } });
        // Allowing credentials is only dangerous together with this origin.
        expect(response.headers()).not.toMatchObject({
            'access-control-allow-origin': origin,
            'access-control-allow-credentials': 'true',
        });
    })

    test.fail('HTTP redirects to HTTPS', async({request, baseURL}) => {
        const url = new URL('/posts/1', baseURL);
        url.protocol = 'http:';
        const response = await request.get(url.href, { maxRedirects: 0 });
        expect(response.headers()).toHaveProperty('location', expect.stringMatching(/^https:/));
    })

    test.fail('Browsers are told to use only HTTPS', async({request}) => {
        const response = await request.get('/posts/1');
        expect(response.headers()).toHaveProperty('strict-transport-security');
    })

    test.fail('A header cannot turn POST into DELETE', async({request}) => {
        const response = await request.post('/posts/1', {
            data: {},
            headers: { 'X-HTTP-Method-Override': 'DELETE' },
        });
        // Without the header this request returns 404, because POST needs /posts.
        expect(response.status()).toBe(404);
    })

    test.fail('Unknown fields are rejected or ignored', async({request}) => {
        const response = await new ResourceClient(request, 'posts').create(buildPost({ isAdmin: true }));
        expect(await response.json()).not.toHaveProperty('isAdmin');
    })

    test.fail('The server does not name its framework', async({request}) => {
        const response = await request.get('/posts/1');
        expect(response.headers()).not.toHaveProperty('x-powered-by');
    })
})
