/** A simple guess at whether text is mostly English. It never says a message is fine. */

const COMMON = new Set(
  'the be to of and a in that have i it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are was were has had been am did does done why where here very much more many such too should may might must shall let please thank thanks hello hi dear call text message reply account card bank money pay today number'.split(' '),
);

// A small set of common Spanish words, enough to tell short Spanish messages apart.
const SPANISH = new Set(
  'de la que el en y los se del las por un para con una su al lo como pero sus le ya este porque esta entre cuando muy sin sobre también hasta hay donde desde todo nos todos les cuenta bloqueada bloqueado llame llama ahora mismo banco tarjeta pago pagar número clave código usted su está son es hola gracias hoy mensaje urgente enviar envíe envie haga clic aquí ganó ganador premio dinero hijo hija nieto abuela'.split(' '),
);

export interface LanguageGuess {
  notEnglish: boolean;
}

export function guessLanguage(original: string): LanguageGuess {
  let letters = 0;
  let nonLatin = 0;
  for (const ch of original.slice(0, 5000)) {
    if (/\p{L}/u.test(ch)) {
      letters++;
      if (!/\p{Script=Latin}/u.test(ch)) nonLatin++;
    }
  }
  if (letters >= 8 && nonLatin / letters > 0.5) return { notEnglish: true };
  const words = original.slice(0, 5000).toLowerCase().match(/[a-zñáéíóúü']+/g) ?? [];
  const spanish = words.filter((w) => SPANISH.has(w)).length;
  const english = words.filter((w) => COMMON.has(w)).length;
  if (words.length >= 3 && spanish / words.length >= 0.4 && english / words.length <= 0.2) return { notEnglish: true };
  if (words.length < 6) return { notEnglish: false };
  const common = words.filter((w) => COMMON.has(w)).length;
  return { notEnglish: common / words.length < 0.12 };
}
