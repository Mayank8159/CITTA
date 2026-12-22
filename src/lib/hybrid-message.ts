// Match only complete social greetings. Preserve questions such as "how r u trained?".
export function hybridMessage(prompt:string){
  const greeting=prompt.trim().toLowerCase().replace(/\s+/g," ");
  return /^(?:(?:hi|hello|hey)[,! ]+)?(?:how (?:are|r) (?:you|u)(?: doing)?(?: today)?|how're you|how's it going|what's up|sup|hi|hello|hey)(?:,? citta)?[?!. ]*$/.test(greeting)
    ? "Hello" : prompt;
}
