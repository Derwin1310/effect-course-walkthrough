import { pipe } from "effect";
import { dual } from "effect/Function";

const sum: {
  (that: number): (self: number) => number;
  (self: number, that: number): number;
} = dual(2, (self: number, that: number): number => self + that);

type Computation<A> = () => A;
type User = {
  id: number;
  name: string;
};

const fetchUser: Computation<User> = () => {
  if (Math.random() > 0.25) {
    return { id: 1, name: "Alice" };
  } else {
    throw new Error("Network Request Failed!");
  }
};

const map =
  <A, B>(f: (value: A) => B) =>
  (self: Computation<A>): Computation<B> => {
    return () => {
      const value = self();
      return f(value);
    };
  };

const mapDual: {
  <A, B>(f: (value: A) => B): (self: Computation<A>) => Computation<B>;
  <A, B>(self: Computation<A>, f: (value: A) => B): Computation<B>;
} = dual(
  2,
  <A, B>(self: Computation<A>, f: (value: A) => B): Computation<B> => {
    return () => {
      const value = self();
      return f(value);
    };
  },
);

const retry =
  <A>(maxAttempts: number) =>
  (self: Computation<A>): Computation<A> => {
    return () => {
      let lastError: unknown;
      for (let i = 0; i < maxAttempts; i++) {
        try {
          return self();
        } catch (e) {
          lastError = e;
          console.log(`Attemp ${i + 1} failed, trying again...`);
        }
      }
      throw lastError;
    };
  };

const retryDual: {
  (maxAttempts: number): <A>(self: Computation<A>) => Computation<A>;
  <A>(self: Computation<A>, maxAttempts: number): Computation<A>;
} = dual(2, <A>(self: Computation<A>, maxAttempts: number): Computation<A> => {
  return () => {
    let lastError: unknown;
    for (let i = 0; i < maxAttempts; i++) {
      try {
        return self();
      } catch (e) {
        lastError = e;
        console.log(`Attemp ${i + 1} failed, trying again...`);
      }
    }
    throw lastError;
  };
});

const catchAll =
  <A, B>(handler: (error: unknown) => B) =>
  (self: Computation<A>): Computation<A | B> => {
    return () => {
      try {
        return self();
      } catch (error) {
        return handler(error);
      }
    };
  };

const catchAllDual: {
  <B>(
    handler: (error: unknown) => B,
  ): <A>(self: Computation<A>) => Computation<A | B>;
  <A, B>(
    self: Computation<A>,
    handler: (error: unknown) => B,
  ): Computation<A | B>;
} = dual(
  2,
  <A, B>(
    self: Computation<A>,
    handler: (error: unknown) => B,
  ): Computation<A | B> => {
    return () => {
      try {
        return self();
      } catch (error) {
        return handler(error);
      }
    };
  },
);

console.log(mapDual(fetchUser, (user) => user.name));
console.log(
  catchAllDual(
    retryDual(
      mapDual(fetchUser, (user) => user.name),
      2,
    ),
    () => null,
  ),
);
console.log(sum(1, 2));

// * console.log(sum(2, 3)) // 5
// * console.log(pipe(2, sum(3))) // 5

const result = pipe(
  fetchUser,
  map((user) => user.id),
  retryDual(3),
  catchAllDual(() => null),
);
