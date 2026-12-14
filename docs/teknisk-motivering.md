# Teknisk motivering: Kontroll

## Beslut

En röd Kontroll får stoppa en merge till `main`, även när jag jobbar ensam, har bråttom och tror att koden fungerar.

## Vad den stoppar och vad den släpper igenom

Kontroll är ett jobb som kör lint, formatering, typkontroll, tester och bygge på varje PR. Blir ett steg rött går PR:en inte att merga.

I [PR #34](https://github.com/Argentino010/Vueutpost/pull/34) räknades en mätpunkt utan höjd som 0 meter. En tur som gick 800 → okänt → 810 meter fick 810 höjdmeter i stället för 10. Felet hade följt med från den gamla React-appen. Jag skrev testet först och pushade det innan fixen, så att det syntes i CI att testet verkligen hittar felet.

Röd körning: https://github.com/Argentino010/Vueutpost/actions/runs/46267645462

Det Kontroll inte ser är hur API:et beter sig mot en riktig databas. Testerna i Kontroll mockar svaren från API:et. När jag kopplade bort DataLoader för användarna gick turlistan från 4 till 53 databasfrågor, och testerna i klienten var fortfarande gröna. Därför finns jobbet Integration bredvid.

## Alternativet jag valde bort

Att jag som admin får gå förbi reglerna (bypass). Så hade jag det i M0, och jag ville ha det så, eftersom att jag jobbar ensam och allting skulle gå snabbare. Jag tog bort det i M1, eftersom att ett undantag inte bara hoppar över godkännandet. Det släpper också igenom röd kod, och den som har mest bråttom är den som använder det.

Kravet på godkännande från någon annan tog jag bort i stället, eftersom att GitHub inte låter mig godkänna mina egna PR:er. Granskningen gör jag själv med checklistan i PR-mallen.

## Priset

- **Väntetid.** Jobbet tog 13–19 sekunder i början och tar runt 30 sekunder nu. Det gäller varje PR, också när jag bara ändrar en text.
- **Stopp för småsaker.** [PR #26](https://github.com/Argentino010/Vueutpost/pull/26) blev röd bara för att en fil inte var formaterad. Koden fungerade, men jag fick ändå göra en ny commit och vänta en gång till.
- **Omkörningar.** Branchen måste vara uppdaterad mot `main`. Har jag flera PR:er efter varandra måste varje PR uppdateras och köras om när den före har mergats.
- **Underhåll.** Regeln letar efter jobbets namn. Byter jag namn på jobbet i `ci.yml` utan att ändra regeln väntar PR:en på en check som aldrig kommer.

## Vad som hade fått mig att byta

Om Kontroll tog mer än ungefär fem minuter hade jag delat upp den i två jobb som körs samtidigt, innan jag tog bort något steg. Om den ofta blev röd utan att något var fel hade jag slutat lita på den, och då hade jag tagit bort det steget som krav tills det var lagat. Om vi var flera i teamet hade jag behållit Kontroll och lagt till kravet på ett godkännande.

## Dokumentationen jag läste

Sidan: [Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets) (GitHub Docs), avsnittet *Require status checks to pass before merging*

Läst: <datum när du har läst sidan>

Det som avgjorde: Sidan beskriver två sätt. Med "strict" måste branchen vara uppdaterad mot `main` innan merge. Med "loose" behövs det inte, men då kan checkarna bli röda efter mergen om två ändringar inte passar ihop. Jag valde strict, fast det ger fler körningar, eftersom att `main` ska vara grön även efter mergen.

Det den inte svarade på: Vilka checkar man ska kräva, och hur lång tid de får ta. Det fick jag bestämma själv.

## Underskrift

<Namn>, <datum>

Jag har skrivit det här själv och kan försvara det muntligt.
