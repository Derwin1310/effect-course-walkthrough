import { Effect, Array } from "effect";

const divide = (a: number, b: number) =>
  Effect.suspend(() => {
    if (b === 0) {
      return Effect.fail(new Error("Cannot divide by 0"));
    }
    return Effect.succeed(a / b);
  });

//Pipe composition solution
const program = Effect.sync(() => ({
  id: "report-123",
  timestamp: new Date().toISOString(),
  values: [10, 20, 30, 40],
})).pipe(
  Effect.map((data) => data.values),
  Effect.filterOrFail(Array.isNonEmptyArray, () => new Error("Empty Array")),
  Effect.flatMap((values) => {
    const sum = values.reduce((acc, current) => acc + current, 0);
    return divide(sum, values.length);
  }),
  Effect.orElseSucceed(() => 0),
);

void Effect.runPromise(program).then(console.log);

const getReport = Effect.sync(() => ({
  id: "report-123",
  timestamp: new Date().toISOString(),
  values: Math.random() > 0.25 ? [10, 20, 30, 40] : Array.empty<number>(),
}));

const fetchMultiplier = (avg: number) =>
  Effect.sync(() => (avg > 30 ? 1.2 : 1.0));

const persist = (id: string, avg: number, adjusted: number) =>
  Effect.sync(() => ({
    id,
    avg,
    adjusted,
    timestamp: new Date().toISOString(),
  }));

//Generators solution to avoid having nested pipes
const gen = Effect.gen(function* () {
  const report = yield* getReport;

  if (Array.isEmptyArray(report.values))
    return yield* Effect.fail(new Error("Empty Array."));

  const sum = report.values.reduce((acc, current) => acc + current, 0);
  const avg = yield* divide(sum, report.values.length);

  yield* fetchMultiplier(avg).pipe(
    Effect.tap((multiplier) => persist(report.id, avg, avg * multiplier)),
  );

  return avg;
}).pipe(Effect.orElseSucceed(() => 0));
