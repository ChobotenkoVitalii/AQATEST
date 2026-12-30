import {test, expect} from '@playwright/test';
import {buildPost} from '../data/testData';
import {albumSchema, commentSchema, photoSchema, postSchema, todoSchema, userSchema} from '../data/apiSchemas';
import {ResourceClient} from '../api-client/Resource.client';

const resources = [
    { name: 'posts', count: 100, schema: postSchema },
    { name: 'comments', count: 500, schema: commentSchema },
    { name: 'albums', count: 100, schema: albumSchema },
    { name: 'photos', count: 5000, schema: photoSchema },
    { name: 'todos', count: 200, schema: todoSchema },
    { name: 'users', count: 10, schema: userSchema },
];

// Every item of the first resource points to an item of the second one.
const relations = [
    { child: 'posts', key: 'userId', parent: 'users' },
    { child: 'comments', key: 'postId', parent: 'posts' },
    { child: 'albums', key: 'userId', parent: 'users' },
    { child: 'photos', key: 'albumId', parent: 'albums' },
    { child: 'todos', key: 'userId', parent: 'users' },
];

test.describe('API: reading data', () => {
    for (const { name, count, schema } of resources) {
        test(`GET /${name} returns ${count} valid items with unique ids`, { tag: '@smoke' }, async({request}) => {
            const response = await new ResourceClient(request, name).list();
            expect(response.status()).toBe(200);
            expect(response.headers()['content-type']).toContain('application/json');
            const items = await response.json();
            expect(schema.array().safeParse(items).error).toBeUndefined();
            expect(items).toHaveLength(count);
            expect(new Set(items.map(({ id }) => id)).size).toBe(count);
        })
    }

    for (const id of [1, 100]) {
        test(`GET /posts/${id} returns that post`, async({request}) => {
            const response = await new ResourceClient(request, 'posts').get(id);
            expect(response.status()).toBe(200);
            const post = await response.json();
            expect(postSchema.safeParse(post).error).toBeUndefined();
            expect(post.id).toBe(id);
        })
    }

    for (const id of [0, 101, -1, 'abc']) {
        test(`GET /posts/${id} returns 404`, async({request}) => {
            const response = await new ResourceClient(request, 'posts').get(id);
            expect(response.status()).toBe(404);
            expect(await response.json()).toEqual({});
        })
    }

    for (const { child, key, parent } of relations) {
        test(`Every ${key} in /${child} exists in /${parent}`, async({request}) => {
            const [children, parents] = await Promise.all([child, parent].map(async(name) => {
                const response = await new ResourceClient(request, name).list();
                return response.json();
            }));
            const parentIds = new Set(parents.map(({ id }) => id));
            expect(children).not.toHaveLength(0);
            expect(children.filter((item) => !parentIds.has(item[key]))).toEqual([]);
        })
    }
})

test.describe('API: filters, nested routes and paging', () => {
    test('GET /posts?userId=1 returns only the posts of user 1', async({request}) => {
        const response = await new ResourceClient(request, 'posts').list({ userId: 1 });
        expect(response.status()).toBe(200);
        const posts = await response.json();
        expect(posts).toHaveLength(10);
        // The API ignores a filter it does not know and returns everything, so check each post.
        expect(posts.filter(({ userId }) => userId !== 1)).toEqual([]);
    })

    test('GET /posts with an unknown user returns an empty list', async({request}) => {
        const response = await new ResourceClient(request, 'posts').list({ userId: 9999 });
        expect(response.status()).toBe(200);
        expect(await response.json()).toEqual([]);
    })

    test('GET /posts/1/comments returns the same comments as the postId filter', async({request}) => {
        const nested = await new ResourceClient(request, 'posts').listNested(1, 'comments');
        const filtered = await new ResourceClient(request, 'comments').list({ postId: 1 });
        expect(nested.status()).toBe(200);
        const comments = await nested.json();
        expect(comments).toHaveLength(5);
        expect(comments.filter(({ postId }) => postId !== 1)).toEqual([]);
        expect(comments).toEqual(await filtered.json());
    })

    // The API documentation does not mention paging, but it works.
    test('GET /posts returns the requested page and the total count', async({request}) => {
        const response = await new ResourceClient(request, 'posts').list({ _page: 2, _limit: 10 });
        expect(response.status()).toBe(200);
        expect(response.headers()['x-total-count']).toBe('100');
        const posts = await response.json();
        expect(posts.map(({ id }) => id)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    })
})

test.describe('API: changing data', () => {
    test('POST /posts returns the new post with an id', { tag: '@smoke' }, async({request}) => {
        const newPost = buildPost();
        const response = await new ResourceClient(request, 'posts').create(newPost);
        expect(response.status()).toBe(201);
        expect(await response.json()).toEqual({ ...newPost, id: 101 });
    })

    test('POST /posts keeps Cyrillic, Chinese and emoji characters', async({request}) => {
        const newPost = buildPost({ title: 'Привіт 你好 🚀' });
        const response = await new ResourceClient(request, 'posts').create(newPost);
        expect(response.status()).toBe(201);
        expect(await response.json()).toEqual({ ...newPost, id: 101 });
    })

    test('PUT /posts/1 replaces the whole post', async({request}) => {
        const newPost = buildPost();
        const response = await new ResourceClient(request, 'posts').replace(1, newPost);
        expect(response.status()).toBe(200);
        expect(await response.json()).toEqual({ ...newPost, id: 1 });
    })

    test('PUT /posts/1 with only a title removes the other fields', async({request}) => {
        const { title } = buildPost();
        const response = await new ResourceClient(request, 'posts').replace(1, { title });
        expect(response.status()).toBe(200);
        expect(await response.json()).toEqual({ id: 1, title });
    })

    test('PATCH /posts/1 changes the title and keeps the other fields', async({request}) => {
        const posts = new ResourceClient(request, 'posts');
        const { title } = buildPost();
        const original = await (await posts.get(1)).json();
        const response = await posts.update(1, { title });
        expect(response.status()).toBe(200);
        expect(await response.json()).toEqual({ ...original, title });
    })

    test('DELETE /posts/1 returns an empty object', async({request}) => {
        const response = await new ResourceClient(request, 'posts').remove(1);
        expect(response.status()).toBe(200);
        expect(await response.json()).toEqual({});
    })

    // JSONPlaceholder confirms every change but never saves it.
    test('A created post is not saved', async({request}) => {
        const posts = new ResourceClient(request, 'posts');
        const created = await posts.create(buildPost());
        expect(created.status()).toBe(201);
        const { id } = await created.json();
        const response = await posts.getUncached(id);
        expect(response.status()).toBe(404);
    })

    test('A changed or deleted post stays the same', async({request}) => {
        const posts = new ResourceClient(request, 'posts');
        const original = await (await posts.getUncached(1)).json();
        expect(postSchema.safeParse(original).error).toBeUndefined();

        const { title } = buildPost();
        expect((await posts.update(1, { title })).status()).toBe(200);
        expect(await (await posts.getUncached(1)).json()).toEqual(original);

        expect((await posts.remove(1)).status()).toBe(200);
        expect(await (await posts.getUncached(1)).json()).toEqual(original);
    })
})
