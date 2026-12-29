import { test, expect } from '@playwright/test';
import {apiDataPost, apiDataPatch} from '../data/testData';

test.describe('Api project', () => {
    test('Get placeholder',async({request}) => {
        const response = await request.get('/posts/1');
        expect(response.status()).toBe(200);
        const body = await response.json();
        expect(body).toEqual({
            id: 1,
            userId: expect.any(Number),
            title: expect.any(String),
            body: expect.any(String),
        });
    })

    test('Post post',async({request}) => {
        const response = await request.post('/posts', {
            data: apiDataPost
        });
        expect(response.status()).toBe(201);
        const body = await response.json();
        expect(body).toEqual({ ...apiDataPost, id: expect.any(Number) });
    })

    test('Patch post',async({request}) => {
        const response = await request.patch('/posts/1', {
            data: apiDataPatch
        });
        expect(response.status()).toBe(200);
        const body = await response.json();
        // Only the patched field changes; the others must still be there.
        expect(body).toEqual({
            id: 1,
            userId: expect.any(Number),
            body: expect.any(String),
            ...apiDataPatch,
        });
    })
})
       