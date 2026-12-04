const entries = [
  ['Chicken Biryani', true, 'chicken biryanis|chicken biriyani|ചിക്കൻ ബിരിയാണി'],
  ['Veg Biryani', true, 'veg biryanis|vegetable biryani|veg biriyani|വെജ് ബിരിയാണി'],
  ['Lime Juice', false, 'lime juices|lemon juice|ലൈം ജ്യൂസ്|നാരങ്ങ വെള്ളം'],
  ['Masala Dosa', true, 'masala dosas|മസാല ദോശ'],
  ['Porotta', false, 'porottas|parotta|parottas|പൊറോട്ട|പറോട്ട'],
  ['Chicken Curry', true, 'ചിക്കൻ കറി'],
  ['Mango Lassi', false, 'mango lassis|മാംഗോ ലസ്സി']
];

export const menu = entries.map(([name]) => name);
const numbers = [
  'one|oru|onnu|ഒരു|ഒന്ന്', 'two|randu|rendu|രണ്ട്|രണ്ടു',
  'three|moonu|moonnu|മൂന്ന്|മൂന്നു', 'four|naalu|നാല്',
  'five|anchu|അഞ്ച്', 'six|aaru|ആറ്', 'seven|ezhu|ഏഴ്',
  'eight|ettu|എട്ട്', 'nine|onpathu|ഒമ്പത്', 'ten|pathu|പത്ത്'
];
const quantityWords = new Map(numbers.flatMap((group, index) =>
  group.split('|').map(word => [word, index + 1])));
const tokenize = text => text.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const phrases = entries.flatMap(([name, spicy, aliases]) =>
  [name.toLowerCase(), ...aliases.split('|')].map(alias => ({ name, spicy, tokens: tokenize(alias) }))
).sort((a, b) => b.tokens.length - a.tokens.length);
const byName = new Map(entries.map(([name, spicy]) => [name, {name, spicy}]));
const customizationPatterns = [
  ['no_onion', /\b(?:no|without) onions?\b|\bonion venda\b|ഉള്ളി വേണ്ട/u, true],
  ['less_sugar', /\b(?:less|low) sugar\b|\bsugar kurachu\b|പഞ്ചസാര കുറ/u, false],
  ['no_sugar', /\b(?:no|without) sugar\b|\bsugar venda\b|പഞ്ചസാര വേണ്ട/u, false],
  ['no_ice', /\b(?:no|without) ice\b|\bice venda\b|ഐസ് വേണ്ട/u, false]
];
const spices = [
  ['none', /\b(?:no spice|not spicy|no chilli|without chilli|eriv venda)\b|എരിവ് വേണ്ട/u],
  ['low', /\b(?:less spicy|less spice|low spice|mild|eriv kurach[au]?|erivu kurakkuka|kurachu eriv)\b|എരിവ് കുറ|കുറച്ച് എരിവ്/u],
  ['medium', /\b(?:medium(?: spicy| spice)?|moderate spice)\b|ഇടത്തരം എരിവ്/u],
  ['high', /\b(?:extra spicy|very spicy|more spicy|high spice|spicy|nalla eriv)\b|എരിവ് കൂട്ടു/u]
];
const remove = /\b(?:remove|delete|drop|venda|ozhivakku|cancel)\b|ഒഴിവാക്ക|നീക്ക|വേണ്ട/u;
const modify = /\b(?:make|change|set|modify|update|increase|decrease|aakku|akkuka|maattu)\b|ആക്ക|മാറ്റ|കൂട്ട|കുറയ്ക്ക/u;
const add = /\b(?:add|include|koodi|koode|cherkku|venam|want|need|get)\b|ചേർക്ക|കൂടി|വേണം/u;
const affirmative = /^(?:yes|yeah|yep|okay|ok|sure|shari)(?: please)?$/u;
const confirm = /^(?:(?:yes|yeah|yep|okay|ok|sure|shari) )?(?:please )?(?:(?:confirm|place)(?: it| (?:(?:my|the|this) )?order)?|go ahead|confirm cheyyu|confirm cheyyuka)(?: please)?$/u;
const confirmMalayalam = /^(?:ശരി|അതെ|(?:ശരി |അതെ )?(?:ഓർഡർ )?(?:ഉറപ്പിക്കൂ|ഉറപ്പിക്കുക|കൺഫേം ചെയ്യൂ|കൺഫേം ചെയ്യുക|confirm))$/u;
const decline = /^(?:no(?: thanks| thank you| not (?:now|yet))?|not (?:now|yet)|(?:do not|don t) (?:confirm|place)(?: it| (?:(?:my|the|this) )?order)?|confirm venda|ഇപ്പോൾ വേണ്ട|ഇപ്പോ വേണ്ട|ഉറപ്പിക്കേണ്ട)$/u;
const review = /^(?:show (?:my |the )?order|what(?: is| s) (?:in )?my order|cart|order summary|ഓർഡർ കാണിക്കൂ|order kaanikkuka)$/u;
const filler = new Set(tokenize('i me my can could would you please want would like to add order need give get include some a an of the make change set modify update increase decrease remove delete drop cancel it that this them all quantity by more another less spicy spice low mild medium moderate high extra very without no not chilli eriv erivu kurachu kurach kurakka kurakkuka nalla venga venda venam enikku enikk enik koodi koode aakku akkuka aaki maattu ozhivakku cherkku biryani biriyani ones thanks thank and please എനിക്ക് എനിക്കു ഒരു വേണം കൂടി ചേർക്കൂ ചേർക്കുക തരൂ അത് ഇത് ആക്കൂ ആക്കുക മാറ്റൂ മാറ്റുക ഒഴിവാക്കൂ ഒഴിവാക്കുക നീക്കൂ വേണ്ട എരിവ് കുറച്ച് കുറയ്ക്കൂ കുറയ്ക്കുക കുറയ്ക്കണം കൂട്ടൂ കൂട്ടുക കൂട്ടണം ഇടത്തരം ബിരിയാണി എണ്ണം മാത്രം'));
const allItems = /\b(?:all|everything|whole order)\b|എല്ലാം/u;
const malayalam = /[\u0D00-\u0D7F]/u;

function parseQuantity(token) {
  if (!token) return undefined;
  const normalized = token.replace(/[൦-൯]/gu, digit => String(digit.codePointAt(0) - 0x0d66));
  return /^\d+$/.test(normalized) ? Number(normalized) : quantityWords.get(token);
}

function mentions(tokens) {
  const found = [];
  for (let index = 0; index < tokens.length; index++) {
    const phrase = phrases.find(({tokens: words}) => words.every((word, offset) => tokens[index + offset] === word));
    if (!phrase) continue;
    const end = index + phrase.tokens.length;
    found.push({...phrase, start: index, end});
    index = end - 1;
  }
  return found;
}

export const emptyOrder = () => ({items: [], status: 'empty', focus: null, pending: ''});

export function processTurn(raw, current = emptyOrder(), locale = 'en-IN') {
  const sentence = raw.toLowerCase().normalize('NFC').trim();
  const localized = locale === 'ml-IN' || malayalam.test(raw);
  const say = (en, ml) => localized ? ml : en;
  const response = (intent, message, state = current) => ({
    order: {intent, items: state.items, status: state.status},
    message,
    language: localized ? 'ml-IN' : 'en-IN',
    state
  });
  const clarify = (en, ml, pending = '') => response(
    'clarify_order', say(en, ml), {...current, pending}
  );
  const words = tokenize(sentence).join(' ');
  if (review.test(words)) {
    return response('review_order', say(
      current.items.map(item => `${item.quantity} ${item.name}`).join(', ') || 'Your order is empty.',
      current.items.map(item => `${item.quantity} ${item.name}`).join(', ') || 'ഓർഡർ ശൂന്യമാണ്.'
    ));
  }
  if (affirmative.test(words) || confirm.test(words) || confirmMalayalam.test(words)) {
    if (current.pending) return clarify('Please answer the previous question before confirming.', 'ഉറപ്പിക്കുന്നതിന് മുമ്പ് കഴിഞ്ഞ ചോദ്യത്തിന് മറുപടി നൽകൂ.', current.pending);
    if (!current.items.length) return clarify('What would you like to order?', 'എന്താണ് ഓർഡർ ചെയ്യേണ്ടത്?');
    return response('confirm_order', say('Your order is confirmed.', 'ഓർഡർ ഉറപ്പിച്ചു.'), {...current, status: 'confirmed'});
  }
  if (decline.test(words)) {
    return response('review_order', say(
      current.status === 'pending_confirmation' ? 'I’ll keep your order open. You can change it or confirm when you’re ready.' :
        current.status === 'confirmed' ? 'Your order is already confirmed.' : 'Okay. Tell me what you’d like when you’re ready.',
      current.status === 'pending_confirmation' ? 'ഓർഡർ ഇപ്പോൾ ഉറപ്പിക്കുന്നില്ല. തയ്യാറാകുമ്പോൾ മാറ്റുകയോ ഉറപ്പിക്കുകയോ ചെയ്യാം.' :
        current.status === 'confirmed' ? 'ഓർഡർ നേരത്തേ ഉറപ്പിച്ചു.' : 'ശരി. തയ്യാറാകുമ്പോൾ എന്താണ് വേണ്ടതെന്ന് പറയൂ.'
    ));
  }
  if (current.pending && tokenize(sentence).length === 1 && parseQuantity(words) !== undefined) {
    return processTurn(current.pending.replace('{quantity}', words), {...current, pending: ''}, locale);
  }
  if (/^(?:clear(?: my| the)? (?:order|cart)|cancel(?: my| the)? order|ഓർഡർ റദ്ദാക്കൂ)$/u.test(words)) {
    return response('clear_order', say('I cleared your order.', 'ഓർഡർ ഒഴിവാക്കി.'), emptyOrder());
  }

  const cart = new Map(current.items.map(item => [item.name, {...item}]));
  const actions = new Set();
  let focus = current.focus;
  let inheritedAction = 'add';
  // Keep decimal numbers together so 1.5 cannot silently become two quantities.
  if (/\d+[.,]\d+/u.test(sentence)) return clarify('Please use a whole-number quantity.', 'മുഴുവൻ സംഖ്യയിൽ അളവ് പറയൂ.');
  const clauses = sentence.split(/[.!?;,+]+|\b(?:and then|and|then|pinne)\b|പിന്നെ/gu);
  for (const clause of clauses) {
    const customizations = customizationPatterns.filter(([, pattern]) => pattern.test(clause));
    const cleaned = customizations.reduce((value, [, pattern]) => value.replace(pattern, ''), clause);
    const tokens = tokenize(cleaned.replace(/\bwith\b/u, ''));
    if (!tokens.length && !customizations.length) continue;
    const spice = spices.find(([, pattern]) => pattern.test(clause))?.[0];
    const customized = spice || customizations.length > 0;
    const action = (remove.test(cleaned) && !/eriv[u]? venda|എരിവ് വേണ്ട/u.test(clause)) ? 'remove'
      : modify.test(clause) ? 'modify' : add.test(clause) ? 'add' : customized ? 'modify' : inheritedAction;
    const named = mentions(tokens);
    const residual = tokens.filter((word, index) =>
      !named.some(({start, end}) => index >= start && index < end) &&
      !filler.has(word) && parseQuantity(word) === undefined
    );
    if (residual.length && !allItems.test(clause)) {
      return clarify(`I couldn't match “${residual.join(' ')}” to the menu. Which menu item did you mean?`,
        `“${residual.join(' ')}” മെനുവിൽ കണ്ടെത്താനായില്ല. ഏത് വിഭവമാണ് വേണ്ടത്?`);
    }
    const targets = [...named];
    if (!targets.length) {
      if (allItems.test(clause) && action === 'remove') targets.push(...[...cart.keys()].map(name => byName.get(name)));
      else if (/biryani|biriyani|ബിരിയാണി/u.test(clause)) {
        targets.push(...[...cart.keys()].filter(name => name.endsWith('Biryani')).map(name => byName.get(name)));
        if (targets.length > 1) return clarify('Which biryani do you mean?', 'ഏത് ബിരിയാണിയാണ് ഉദ്ദേശിച്ചത്?');
      } else if (focus && cart.has(focus) && (customized || action === 'remove' || action === 'modify' || /\b(?:more|another|it|that)\b|അത്|കൂടി/u.test(clause))) {
        targets.push(byName.get(focus));
      }
    }
    if (!targets.length) return clarify('Which menu item would you like?', 'മെനുവിലെ ഏത് വിഭവമാണ് വേണ്ടത്?');

    for (const [index, target] of targets.entries()) {
      if (spice && !target.spicy) return clarify(`${target.name} has no spice option.`, `${target.name} എരിവ് മാറ്റാൻ കഴിയില്ല.`);
      const before = parseQuantity(tokens[target.start - 1]);
      const next = targets[index + 1];
      const after = next?.start === target.end + 1 ? undefined : parseQuantity(tokens[target.end]);
      const fallback = targets.length === 1 ? tokens.map(parseQuantity).find(value => value !== undefined) : undefined;
      const quantity = before ?? after ?? fallback;
      if (quantity !== undefined && (quantity < 1 || quantity > 99 || /(?:^|\s)-\d/u.test(clause))) {
        return clarify('Please give a quantity between 1 and 99.', '1 മുതൽ 99 വരെയുള്ള അളവ് പറയൂ.');
      }
      const existing = cart.get(target.name);
      // A spice-only phrase for an existing dish edits it. With a new named dish it starts a line.
      const operation = action === 'modify' && customized && !existing && named.length && !modify.test(clause) ? 'add' : action;
      if (operation !== 'add' && !existing) {
        return clarify(`${target.name} is not in your order.`, `${target.name} ഓർഡറിൽ ഇല്ല.`);
      }
      if (operation === 'modify' && quantity === undefined && !customized) {
        return clarify(`How many ${target.name} should I set?`, `${target.name} എത്ര വേണം?`,
          sentence.replace(clause, `make ${target.name} {quantity}`));
      }
      const relative = /\b(?:increase|decrease)\b/u.test(clause) && /\bby\b/u.test(clause);
      const nextQuantity = operation === 'add' ? (existing?.quantity ?? 0) + (quantity ?? 1)
        : operation === 'remove' ? (quantity === undefined ? 0 : existing.quantity - quantity)
        : relative && quantity !== undefined ? existing.quantity + quantity * (/\bdecrease\b/u.test(clause) ? -1 : 1)
        : quantity ?? existing.quantity;
      if (nextQuantity > 99 || nextQuantity < 0 || (operation === 'modify' && nextQuantity === 0)) {
        return clarify(`Check the quantity for ${target.name}.`, `${target.name} അളവ് പരിശോധിക്കൂ.`);
      }
      const beverage = ['Lime Juice', 'Mango Lassi'].includes(target.name);
      if (customizations.some(([, , foodOnly]) => foodOnly === beverage)) {
        return clarify(`That customization is unavailable for ${target.name}.`, `${target.name} ഇങ്ങനെ മാറ്റാൻ കഴിയില്ല.`);
      }
      if (nextQuantity === 0) cart.delete(target.name);
      else {
        const item = {...existing, name: target.name, quantity: nextQuantity, ...(spice && {spice_level: spice})};
        if (customizations.length) {
          const requested = customizations.map(([name]) => name);
          const previous = (item.customizations ?? []).filter(name =>
            !name.endsWith('_sugar') || !requested.some(value => value.endsWith('_sugar'))
          );
          item.customizations = [...new Set([...previous, ...requested])];
        }
        cart.set(target.name, item);
      }
      focus = target.name;
      actions.add(operation);
    }
    inheritedAction = action === 'remove' ? 'remove' : 'add';
  }
  if (!actions.size) return clarify('Please tell me what you would like to order.', 'എന്താണ് ഓർഡർ ചെയ്യേണ്ടത് എന്ന് പറയൂ.');
  const items = [...cart.values()];
  const status = items.length ? 'pending_confirmation' : 'empty';
  let intent = 'modify_order';
  if (!current.items.length && actions.has('add')) intent = 'create_order';
  else if (actions.size === 1 && actions.has('add')) intent = 'add_items';
  else if (actions.size === 1 && actions.has('remove')) intent = 'remove_items';
  const summary = items.map(item => {
    const notes = [item.spice_level && `${item.spice_level} spice`, ...(item.customizations ?? []).map(note => note.replaceAll('_', ' '))].filter(Boolean);
    return `${item.quantity} ${item.name}${notes.length ? ` (${notes.join(', ')})` : ''}`;
  }).join(', ');
  return response(intent, items.length
    ? say(`Your order has ${summary}. Would you like to confirm?`, `ഓർഡറിൽ ${summary}. ഉറപ്പിക്കണോ?`)
    : say('Your order is now empty.', 'ഇപ്പോൾ ഓർഡർ ശൂന്യമാണ്.'), {
    items, status, focus: cart.has(focus) ? focus : items.at(-1)?.name ?? null, pending: ''
  });
}
