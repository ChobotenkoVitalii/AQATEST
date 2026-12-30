import {faker} from '@faker-js/faker';
export const newUser1 = {
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
    // example.com is reserved for tests, so no real mailbox can receive anything.
    email: faker.internet.email({ provider: 'example.com' }),
    password: faker.internet.password(),
    city: faker.location.city(),
    country:'Ukraine',
    phoneNumber:'+380' + faker.string.numeric({ length: 9, allowLeadingZeros: false }),
    streetAddress:faker.location.streetAddress(),
    zipCode:faker.location.zipCode(),
}

// Ids the shop puts in its element ids, such as "product-add-5" and "cart-item-name-5".
export const productIds = {
    tablet: 5,
    coffeeMachine: 6,
}

export const cardData = {
    cardNumber:process.env.CARD_NUMBER,
    cardDate:process.env.CARD_DATE,
    cardCvv:faker.finance.creditCardCVV(),
}

// A valid post with random content. Pass the fields that matter for the test.
export function buildPost(overrides = {}) {
    return {
        title: faker.lorem.sentence(),
        body: faker.lorem.paragraph(),
        userId: faker.number.int({ min: 1, max: 10 }),
        ...overrides,
    };
}
