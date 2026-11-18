// L1 start-up probe (TypeScript): erasable type annotations only, so Node's type stripping can run it.
interface Greeting {
  text: string;
}
const g: Greeting = { text: "ok" };
console.log(g.text);
