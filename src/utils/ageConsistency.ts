/**
 * Pure utilities to keep wrestler biographies synchronized with their official age
 * without modifying historical milestones (debut age, retirement age, or career span).
 */

const CURRENT_AGE_ROLE_PATTERN =
  /\b(Veterano calculador|Veterano astuto|Atleta|Maestro callejero|Volador mexicano|Joven luchadora enmascarada|Luchadora enmascarada|Peleador callejero canadiense|Sensación joshi) de (\d{2}) años\b/i;

export function syncBioCurrentAge(bio: string, age: number): string {
  if (!bio || !Number.isFinite(age) || age <= 0) return bio;
  const roundedAge = Math.round(age);
  let next = bio;

  // 1. Update generated age clauses from buildUniqueBiography()
  next = next.replace(
    /\bCon apenas \d{2} años y hambre de consagrarse pronto\b/g,
    roundedAge >= 38
      ? `Con ${roundedAge} años y amplia trayectoria en el circuito profesional`
      : roundedAge >= 24
      ? `A sus ${roundedAge} años en plena madurez atlética`
      : `Con apenas ${roundedAge} años y hambre de consagrarse pronto`
  );

  next = next.replace(
    /\bA sus \d{2} años en plena madurez atlética\b/g,
    roundedAge >= 38
      ? `Con ${roundedAge} años y amplia trayectoria en el circuito profesional`
      : `A sus ${roundedAge} años en plena madurez atlética`
  );

  next = next.replace(
    /\bCon \d{2} años y amplia trayectoria en el circuito profesional\b/g,
    `Con ${roundedAge} años y amplia trayectoria en el circuito profesional`
  );

  // 2. Update standalone current-age phrases ("A sus 51 años conserva...")
  next = next.replace(/\bA sus \d{2} años\b/g, `A sus ${roundedAge} años`);

  // 3. Update hand-authored opening age descriptions without touching debut/retirement phrases
  next = next.replace(CURRENT_AGE_ROLE_PATTERN, (_match, roleRaw: string) => {
    const isJovenFemale = /^joven luchadora enmascarada$/i.test(roleRaw);
    const normalizedRole =
      isJovenFemale && roundedAge >= 28
        ? roleRaw[0] === 'J'
          ? 'Luchadora enmascarada'
          : 'luchadora enmascarada'
        : roleRaw;
    return `${normalizedRole} de ${roundedAge} años`;
  });

  // 4. Heal impossible "décadas de colmillo" claim on young/prime wrestlers (< 36 years old)
  if (roundedAge < 36) {
    next = next.replace(
      /\b([Uu])sa décadas de colmillo y experiencia para controlar el ritmo de cualquier lucha\b/g,
      (_m, first: string) =>
        `${first === 'U' ? 'L' : 'l'}ee el ritmo del combate con madurez táctica y frialdad superior`
    );
  }

  return next;
}
