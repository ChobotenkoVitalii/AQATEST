import {z} from 'zod';

const id = z.int().positive();
const text = z.string().min(1);

// Strict objects: a missing field and an unexpected one both fail the test.
export const postSchema = z.strictObject({
    id,
    userId: id,
    title: text,
    body: text,
});

export const commentSchema = z.strictObject({
    id,
    postId: id,
    name: text,
    email: z.email(),
    body: text,
});

export const albumSchema = z.strictObject({
    id,
    userId: id,
    title: text,
});

export const photoSchema = z.strictObject({
    id,
    albumId: id,
    title: text,
    url: z.url(),
    thumbnailUrl: z.url(),
});

export const todoSchema = z.strictObject({
    id,
    userId: id,
    title: text,
    completed: z.boolean(),
});

export const userSchema = z.strictObject({
    id,
    name: text,
    username: text,
    email: z.email(),
    phone: text,
    website: text,
    address: z.strictObject({
        street: text,
        suite: text,
        city: text,
        zipcode: text,
        geo: z.strictObject({
            lat: text,
            lng: text,
        }),
    }),
    company: z.strictObject({
        name: text,
        catchPhrase: text,
        bs: text,
    }),
});
