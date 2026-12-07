import type { Meme } from "./types";

/**
 * Community memes.
 *
 * Rules used for this dataset:
 * - `description` is the joke, `context` is the real-world background. The two
 *   are never mixed, and community running jokes say so explicitly.
 * - No health, grief, family or private-life humour. Nothing here is presented
 *   as an official statistic.
 * - Highest rarity first.
 */
export const memes: Meme[] = [
  {
    id: "gp2-engine",
    title: "GP2 Engine",
    subject: "Fernando Alonso",
    quote: "GP2 engine! GP2!",
    description:
      "Un moteur de GP2, une radio de légende. Depuis, chaque panne de puissance est immédiatement classée en catégorie GP2.",
    context:
      "Grand Prix du Japon 2015 à Suzuka : au volant de la McLaren-Honda, Fernando Alonso critique à la radio le manque de puissance de son moteur. La séquence devient l'un des mèmes les plus célèbres de la F1 moderne.",
    rarity: "iconic",
    motif: "engine",
    tags: ["Fernando Alonso", "McLaren", "Honda"],
  },
  {
    id: "halo-saved",
    title: "Halo Saved",
    subject: "Romain Grosjean",
    quote: "Halo saved.",
    description:
      "Le halo, longtemps moqué, est devenu en quelques secondes la pièce la plus respectée du règlement technique.",
    context:
      "Grand Prix de Bahreïn 2020 : Romain Grosjean sort violemment en piste, sa monoplace traverse la barrière et prend feu. Le pilote s'extrait lui-même du cockpit ; le halo est crédité d'avoir préservé un espace vital. Un moment traité avec respect par toute la communauté.",
    rarity: "iconic",
    motif: "crash",
    tags: ["Romain Grosjean", "Sécurité"],
  },
  {
    id: "multi-21",
    title: "Multi 21",
    subject: "Sebastian Vettel",
    quote: "Multi 21, Seb. Multi 21.",
    description:
      "Deux mots, un chiffre, et une décennie de débats sur la hiérarchie interne chez Red Bull.",
    context:
      "Grand Prix de Malaisie 2013 : Red Bull demande à ses pilotes de conserver leurs positions, Sebastian Vettel dépasse Mark Webber et s'impose. Le message radio devient une référence immédiate.",
    rarity: "iconic",
    motif: "radio",
    tags: ["Sebastian Vettel", "Mark Webber", "Red Bull"],
  },
  {
    id: "simply-lovely",
    title: "Simply Lovely",
    subject: "Max Verstappen",
    quote: "Simply lovely.",
    description:
      "Deux mots prononcés avec le calme d'un joueur d'échecs, systématiquement suivis d'un dépassement humiliant.",
    context:
      "Expression récurrente de Max Verstappen, notamment à la radio et en course en ligne, devenue un réflexe de la communauté pour commenter une manœuvre parfaitement exécutée.",
    rarity: "mythic",
    motif: "radio",
    tags: ["Max Verstappen", "Red Bull"],
  },
  {
    id: "no-michael-no",
    title: "No Michael, No!",
    subject: "Toto Wolff",
    quote: "No Michael! No no Michael, this was so not right!",
    description:
      "La radio la plus tendue de l'histoire récente, devenue sonnerie de téléphone pour une génération de fans.",
    context:
      "Grand Prix d'Abou Dabi 2021 : après la voiture de sécurité, la course est relancée pour un dernier tour et Max Verstappen dépasse Lewis Hamilton pour le titre. Toto Wolff s'adresse à la direction de course à la radio ; la séquence fait le tour du monde.",
    rarity: "mythic",
    motif: "radio",
    tags: ["Toto Wolff", "Mercedes", "2021"],
  },
  {
    id: "is-that-glock",
    title: "Is That Glock?",
    subject: "Timo Glock",
    quote: "Is that Glock going slowly?",
    description:
      "La question la plus stressante jamais posée à un commentateur, et la réponse la plus soulageante pour un pilote britannique.",
    context:
      "Grand Prix du Brésil 2008 : dernier tour, Lewis Hamilton doit doubler pour être champion. Timo Glock, en pneus secs sous la pluie, ralentit ; Martin Brundle pose la question devenue culte.",
    rarity: "mythic",
    motif: "flag",
    tags: ["Lewis Hamilton", "Timo Glock", "2008"],
  },
  {
    id: "senna-monaco-1984",
    title: "Monaco 1984",
    subject: "Ayrton Senna",
    description:
      "Un rookie, une pluie monégasque, et une course arrêtée au moment où le miracle allait se produire.",
    context:
      "Grand Prix de Monaco 1984 : Ayrton Senna, débutant chez Toleman, remonte de la treizième place jusqu'à la deuxième sous la pluie avant que la course ne soit interrompue. Cette performance reste un moment fondateur de sa légende.",
    rarity: "mythic",
    motif: "rain",
    tags: ["Ayrton Senna", "Monaco", "1984"],
  },
  {
    id: "abu-dhabi-2021",
    title: "Un Tour Pour L'Histoire",
    subject: "Max Verstappen",
    description:
      "Une saison entière de duel compilée en un seul tour, avec un scénario que même un scénariste n'aurait pas osé.",
    context:
      "Grand Prix d'Abou Dabi 2021 : Max Verstappen et Lewis Hamilton arrivent à égalité de points pour la dernière manche. Après la voiture de sécurité, Verstappen chausse des pneus tendres et dépasse Hamilton dans l'ultime tour pour décrocher son premier titre.",
    rarity: "mythic",
    motif: "flag",
    tags: ["Max Verstappen", "Lewis Hamilton", "2021"],
  },
  {
    id: "ferrari-masterplan",
    title: "Le Masterplan Ferrari",
    subject: "Ferrari",
    description:
      "Un plan si secret que même le muret Ferrari semble découvrir les détails en même temps que vous.",
    context:
      "Blague communautaire récurrente sur les décisions stratégiques de Ferrari, née des nombreux choix de pneus et d'arrêts débattus par les fans. Aucun plan officiel de ce nom n'existe.",
    rarity: "mythic",
    motif: "strategy",
    tags: ["Ferrari", "Stratégie"],
  },
  {
    id: "valtteri-its-james",
    title: "Valtteri, It's James",
    subject: "Valtteri Bottas",
    quote: "Valtteri, it's James.",
    description:
      "La phrase la plus polie jamais utilisée pour demander à un coéquipier de s'écarter. Même la consigne était courtoise.",
    context:
      "Grand Prix de Russie 2018 : Mercedes demande à Valtteri Bottas de laisser passer Lewis Hamilton. Toto Wolff intervient à la radio avec cette formule, devenue un classique des consignes d'équipe.",
    rarity: "legendary",
    motif: "radio",
    tags: ["Valtteri Bottas", "Mercedes", "2018"],
  },
  {
    id: "bwoah",
    title: "Bwoah",
    subject: "Kimi Räikkönen",
    quote: "Bwoah.",
    description:
      "Une onomatopée complète, un point final, une philosophie de vie. Kimi a dit plus en une syllabe que certains en une saison.",
    context:
      "Tic de langage de Kimi Räikkönen en conférence de presse, repris en boucle par la communauté pour saluer son flegme légendaire.",
    rarity: "legendary",
    motif: "radio",
    tags: ["Kimi Räikkönen"],
  },
  {
    id: "leave-me-alone",
    title: "Leave Me Alone",
    subject: "Kimi Räikkönen",
    quote: "Leave me alone, I know what I'm doing.",
    description:
      "Le seul pilote capable de dire à son ingénieur de se taire tout en signant le meilleur tour de la course.",
    context:
      "Grand Prix d'Abou Dabi 2012 : alors qu'il se bat pour la victoire avec Lotus, Kimi Räikkönen répond sèchement à son ingénieur qui lui donne des consignes. Il remporte la course.",
    rarity: "legendary",
    motif: "radio",
    tags: ["Kimi Räikkönen", "Lotus", "2012"],
  },
  {
    id: "you-will-not-have-the-drink",
    title: "You Will Not Have The Drink",
    subject: "Kimi Räikkönen",
    quote: "You will not have the drink.",
    description:
      "L'hydratation est un droit fondamental. Ferrari a découvert qu'on pouvait le suspendre par radio.",
    context:
      "Message radio de Ferrari à Kimi Räikkönen dont la boisson d'hydratation ne fonctionnait pas en course. La formulation, d'un fatalisme absolu, est devenue culte.",
    rarity: "legendary",
    motif: "radio",
    tags: ["Kimi Räikkönen", "Ferrari"],
  },
  {
    id: "we-are-checking",
    title: "We Are Checking",
    subject: "Ferrari",
    quote: "We are checking.",
    description:
      "La réponse universelle à toute question stratégique. Elle fonctionne aussi pour les impôts, les travaux et les relations humaines.",
    context:
      "Formule récurrente des ingénieurs Ferrari à la radio, popularisée par les échanges avec Charles Leclerc. Les fans en ont fait le symbole d'une information toujours en cours de vérification.",
    rarity: "legendary",
    motif: "binoculars",
    tags: ["Ferrari", "Stratégie"],
  },
  {
    id: "fernando-is-faster",
    title: "Fernando Is Faster Than You",
    subject: "Felipe Massa",
    quote: "Fernando is faster than you. Can you confirm you understood that message?",
    description:
      "La consigne d'équipe la plus célèbre du monde, livrée avec la délicatesse d'un faire-part de mariage.",
    context:
      "Grand Prix d'Allemagne 2010 : Ferrari demande à Felipe Massa de laisser passer Fernando Alonso. L'échange radio est resté célèbre et l'écurie a été sanctionnée pour cette consigne.",
    rarity: "legendary",
    motif: "radio",
    tags: ["Felipe Massa", "Fernando Alonso", "Ferrari"],
  },
  {
    id: "not-bad-number-two",
    title: "Not Bad For A Number Two",
    subject: "Mark Webber",
    quote: "Not bad for a number two driver.",
    description:
      "La réponse la plus élégante à une aile avant offerte à quelqu'un d'autre : gagner puis sourire en conférence de presse.",
    context:
      "Grand Prix de Grande-Bretagne 2010 : Mark Webber s'impose à Silverstone quelques heures après avoir vu une pièce aérodynamique transférée à son coéquipier. Sa déclaration à l'arrivée est restée culte.",
    rarity: "legendary",
    motif: "podium",
    tags: ["Mark Webber", "Red Bull", "2010"],
  },
  {
    id: "trulli-train",
    title: "The Trulli Train",
    subject: "Jarno Trulli",
    quote: "Choo choo.",
    description:
      "Un train peut en cacher un autre, mais il ne dépasse jamais la locomotive. Surtout pas quand la locomotive est une Toyota.",
    context:
      "Jarno Trulli était réputé pour ses qualifications brillantes et un rythme de course plus prudent, créant de longues files de voitures derrière lui. Le phénomène a été baptisé « Trulli train » par la communauté.",
    rarity: "legendary",
    motif: "drs",
    tags: ["Jarno Trulli", "Toyota"],
  },
  {
    id: "maldonado-experience",
    title: "The Maldonado Experience",
    subject: "Pastor Maldonado",
    description:
      "Une victoire en Grand Prix, un titre de spectateur de l'année, et une assurance tous risques qui a dû embaucher.",
    context:
      "Pastor Maldonado a remporté le Grand Prix d'Espagne 2012 avec Williams, tout en étant impliqué dans de nombreux incidents durant sa carrière. La communauté a fait de ses courses un genre à part entière.",
    rarity: "legendary",
    motif: "crash",
    tags: ["Pastor Maldonado", "Williams"],
  },
  {
    id: "short-view-past",
    title: "A Short View Back To The Past",
    subject: "Sebastian Vettel",
    quote: "Gentlemen, a short view back to the past...",
    description:
      "Une imitation d'ingénieur devenue la référence absolue pour décrire une situation inutilement compliquée.",
    context:
      "En conférence de presse, Sebastian Vettel se lance dans une longue tirade imitant les communications techniques de la F1. La séquence est devenue l'une des plus rejouées de l'histoire récente.",
    rarity: "legendary",
    motif: "radio",
    tags: ["Sebastian Vettel"],
  },
  {
    id: "drive-to-survive",
    title: "Drive To Survive",
    subject: "Netflix",
    description:
      "Un documentaire sur la F1 où les freins couinent plus fort que dans un film d'horreur et où chaque repas est filmé sous trois angles.",
    context:
      "Diffusée depuis 2019, la série documentaire a élargi le public de la F1, notamment aux États-Unis, en dramatisant les rivalités de la saison. Elle est aussi devenue une source inépuisable de mèmes.",
    rarity: "legendary",
    motif: "flag",
    tags: ["Netflix", "Médias"],
  },
  {
    id: "guenther-f-bombs",
    title: "Guenther's Vocabulary",
    subject: "Guenther Steiner",
    description:
      "Un homme capable de résumer une saison entière en trois mots, dont deux sont bippés.",
    context:
      "Ancien directeur de Haas, Guenther Steiner est devenu une figure populaire de Drive to Survive grâce à son franc-parler et ses coups de gueule. Ses interventions sont systématiquement assorties de bips.",
    rarity: "legendary",
    motif: "radio",
    tags: ["Guenther Steiner", "Haas"],
  },
  {
    id: "lauda-1976",
    title: "Le Retour De Niki",
    subject: "Niki Lauda",
    description:
      "Six semaines après un accident terrible, il remonte dans la voiture. Le courage n'a pas besoin d'effets spéciaux.",
    context:
      "Niki Lauda est revenu en compétition au Grand Prix d'Italie 1976, six semaines après son accident au Nürburgring, alors qu'il luttait pour le titre. Son retour reste l'un des plus grands moments de courage du sport.",
    rarity: "legendary",
    motif: "helmet",
    tags: ["Niki Lauda", "1976"],
  },
  {
    id: "senna-prost",
    title: "Senna vs Prost",
    subject: "Ayrton Senna",
    description:
      "Deux coéquipiers, un virage, et assez de matière pour alimenter les débats jusqu'à la fin des temps.",
    context:
      "Ayrton Senna et Alain Prost ont été coéquipiers chez McLaren en 1988 et 1989, puis rivaux pour le titre. Leurs affrontements à Suzuka en 1989 et 1990 sont parmi les plus célèbres de l'histoire de la F1.",
    rarity: "legendary",
    motif: "trophy",
    tags: ["Ayrton Senna", "Alain Prost", "McLaren"],
  },
  {
    id: "papaya-rules",
    title: "Papaya Rules",
    subject: "McLaren",
    quote: "Papaya rules.",
    description:
      "Un règlement interne écrit en orange pastel, dont l'article premier est visiblement de ne pas trop clarifier l'article deux.",
    context:
      "En 2024, McLaren a utilisé l'expression « papaya rules » pour désigner ses règles internes de course entre Lando Norris et Oscar Piastri. Le sujet des consignes d'équipe a animé la fin de saison.",
    rarity: "legendary",
    motif: "radio",
    tags: ["McLaren", "Lando Norris", "Oscar Piastri"],
  },
  {
    id: "mclaren-honda-years",
    title: "Les Années McLaren-Honda",
    subject: "McLaren",
    description:
      "Un mariage prestigieux, une puissance absente, et un moteur qui a fini par devenir une marque d'humour.",
    context:
      "Entre 2015 et 2017, McLaren a utilisé des moteurs Honda avec de grandes difficultés de performance et de fiabilité. La période a donné lieu à de nombreux mèmes, dont le fameux GP2 engine.",
    rarity: "legendary",
    motif: "engine",
    tags: ["McLaren", "Honda"],
  },
  {
    id: "gasly-monza-2020",
    title: "Gasly À Monza",
    subject: "Pierre Gasly",
    description:
      "Un Français, une AlphaTauri, et un podium qui a fait pleurer plus de gens que la fin d'une série.",
    context:
      "Grand Prix d'Italie 2020 : Pierre Gasly remporte sa première victoire en F1 avec AlphaTauri, quelques mois après avoir été rétrogradé de Red Bull. Un des plus beaux contes de la décennie.",
    rarity: "legendary",
    motif: "trophy",
    tags: ["Pierre Gasly", "AlphaTauri", "2020"],
  },
  {
    id: "lights-out-away-we-go",
    title: "Lights Out And Away We Go",
    subject: "David Croft",
    quote: "It's lights out and away we go!",
    description:
      "Cinq mots qui déclenchent plus d'adrénaline que la plupart des films d'action, prononcés cinq secondes après l'extinction des feux.",
    context:
      "Formule signature du commentateur David Croft au départ de chaque Grand Prix. Elle est devenue indissociable de la F1 moderne.",
    rarity: "legendary",
    motif: "flag",
    tags: ["Commentaire", "David Croft"],
  },
  {
    id: "hulkenberg-podium",
    title: "Enfin Sur Le Podium",
    subject: "Nico Hülkenberg",
    description:
      "Deux cent trente-neuf départs, zéro podium, puis un dimanche anglais où le destin a enfin lu son courrier.",
    context:
      "Nico Hülkenberg a longtemps détenu le record du plus grand nombre de départs en F1 sans podium. Il décroche finalement son premier podium au Grand Prix de Grande-Bretagne 2025 avec Sauber.",
    rarity: "legendary",
    motif: "podium",
    tags: ["Nico Hülkenberg", "Sauber"],
  },
  {
    id: "shoey-ritual",
    title: "The Shoey",
    subject: "Daniel Ricciardo",
    quote: "Let's do a shoey.",
    description:
      "Une chaussure, du champagne, et une tradition qui a contaminé des podiums entiers. Les podologues du paddock ont renoncé.",
    context:
      "À partir de 2016, Daniel Ricciardo a popularisé le « shoey » sur les podiums : boire du champagne dans sa chaussure de course. La célébration a été reprise par plusieurs autres pilotes et par des stars invitées.",
    rarity: "epic",
    motif: "shoey",
    tags: ["Daniel Ricciardo", "Podium"],
  },
  {
    id: "stroll-experience",
    title: "The Stroll Experience",
    subject: "Lance Stroll",
    description:
      "Un package complet : des qualifications sous la pluie dignes d'un champion, et des dimanches qui font travailler les commissaires.",
    context:
      "Lance Stroll, pilote Aston Martin et fils de Lawrence Stroll, a connu des hauts spectaculaires comme sa pole sous la pluie à Istanbul en 2020, et des courses plus compliquées. La communauté a baptisé ce mélange « Stroll Experience ».",
    rarity: "epic",
    motif: "helmet",
    tags: ["Lance Stroll", "Aston Martin"],
  },
  {
    id: "where-is-checo",
    title: "Where Is Checo?",
    subject: "Sergio Pérez",
    description:
      "Un coéquipier de Verstappen disparaît souvent au classement. Les fans ont lancé un avis de recherche permanent, avec prime à la clé.",
    context:
      "En 2024, les écarts de performance entre Sergio Pérez et Max Verstappen chez Red Bull ont alimenté les discussions et les mèmes, jusqu'à la séparation annoncée en fin de saison.",
    rarity: "epic",
    motif: "binoculars",
    tags: ["Sergio Pérez", "Red Bull"],
  },
  {
    id: "pain-department",
    title: "Pain Department",
    subject: "Charles Leclerc",
    description:
      "Le service après-vente émotionnel de Ferrari, ouvert tous les dimanches, avec vue imprenable sur la stratégie en cours.",
    context:
      "Blague communautaire autour des malheurs sportifs de Charles Leclerc, notamment pendant la lutte pour le titre en 2022 et ses déboires à domicile à Monaco. Le pilote en joue lui-même parfois.",
    rarity: "epic",
    motif: "helmet",
    tags: ["Charles Leclerc", "Ferrari"],
  },
  {
    id: "hammer-time",
    title: "Hammer Time",
    subject: "Lewis Hamilton",
    quote: "It's hammer time.",
    description:
      "Deux mots qui annoncent officiellement la fin de la course pour les pneus adverses et le début du mode panique à la radio.",
    context:
      "Message récurrent de l'ingénieur de Lewis Hamilton, Peter Bonnington, pour lui demander d'attaquer à fond. L'expression est devenue indissociable des remontées du pilote britannique.",
    rarity: "epic",
    motif: "radio",
    tags: ["Lewis Hamilton", "Mercedes"],
  },
  {
    id: "rosberg-2016",
    title: "Le Titre Puis La Retraite",
    subject: "Nico Rosberg",
    description:
      "Gagner le championnat, puis annoncer sa retraite cinq jours plus tard. Certains appellent ça une sortie par la grande porte, d'autres un rage quit de luxe.",
    context:
      "Nico Rosberg a remporté le titre mondial 2016 face à Lewis Hamilton, puis a annoncé sa retraite sportive quelques jours plus tard, invoquant le coût personnel de la lutte pour le titre.",
    rarity: "epic",
    motif: "trophy",
    tags: ["Nico Rosberg", "Mercedes", "2016"],
  },
  {
    id: "we-are-investigating",
    title: "We Are Investigating",
    subject: "La FIA",
    quote: "We are investigating.",
    description:
      "Une notification qui tombe toujours au pire moment, comme un contrôle de bagages à main juste avant l'embarquement.",
    context:
      "Formule standard utilisée par la direction de course pour annoncer l'examen d'un incident. La communauté l'a transformée en running gag sur les décisions arbitrales.",
    rarity: "epic",
    motif: "binoculars",
    tags: ["FIA", "Arbitrage"],
  },
  {
    id: "ferrari-strategy",
    title: "Ferrari Strategy Meeting",
    subject: "Ferrari",
    description:
      "Une réunion stratégique si avancée que personne n'ose demander qui a validé le choix des pneus.",
    context:
      "Les décisions stratégiques de Ferrari sont scrutées depuis des décennies par les fans, qui en ont fait une source inépuisable de mèmes. Le sujet porte sur des choix sportifs réels, sans accuser personne personnellement.",
    rarity: "epic",
    motif: "strategy",
    tags: ["Ferrari", "Stratégie"],
  },
  {
    id: "its-a-yoke",
    title: "It's A Yoke",
    subject: "Sebastian Vettel",
    quote: "It's a yoke.",
    description:
      "Une critique de dispositif de sécurité devenue une réplique polyvalente pour qualifier tout objet inutile, du pare-soleil au règlement technique.",
    context:
      "Réplique de Sebastian Vettel à propos du halo, dispositif de protection introduit en 2018, reprise par la communauté. Le halo a depuis été salué pour avoir protégé plusieurs pilotes.",
    rarity: "epic",
    motif: "radio",
    tags: ["Sebastian Vettel", "Halo"],
  },
  {
    id: "honestly-what-are-we-doing",
    title: "Honestly, What Are We Doing?",
    subject: "Sebastian Vettel",
    quote: "Honestly, what are we doing?",
    description:
      "La question existentielle de tout joueur de fantasy league un dimanche soir, face à une stratégie incompréhensible.",
    context:
      "Exaspération de Sebastian Vettel à la radio face à une décision d'équipe, devenue une formule passe-partout pour exprimer l'incompréhension devant la stratégie.",
    rarity: "epic",
    motif: "radio",
    tags: ["Sebastian Vettel"],
  },
  {
    id: "el-plan",
    title: "El Plan",
    subject: "Fernando Alonso",
    description:
      "Un plan si long terme qu'il traversait trois écuries, deux motoristes et une décennie d'attente. À la fin, il y avait bien des podiums au bout.",
    context:
      "Expression popularisée par Fernando Alonso autour de son projet de retour au sommet. Elle accompagne sa carrière chez Aston Martin, où il est monté sur le podium dès 2023.",
    rarity: "epic",
    motif: "strategy",
    tags: ["Fernando Alonso", "Aston Martin"],
  },
  {
    id: "red-5",
    title: "Red 5",
    subject: "Nigel Mansell",
    description:
      "Un numéro, une moustache, une voiture rouge et un public qui n'a jamais eu besoin de rappel pour s'en souvenir.",
    context:
      "Nigel Mansell a couru avec le numéro 5 et la célèbre Williams-Renault rouge en 1992, saison de son titre mondial. « Red 5 » est resté son surnom.",
    rarity: "epic",
    motif: "helmet",
    tags: ["Nigel Mansell", "Williams", "1992"],
  },
  {
    id: "silver-arrows",
    title: "Silver Arrows",
    subject: "Mercedes",
    description:
      "Une livrée née d'une histoire de peinture retirée pour gagner du poids, et devenue la marque d'une domination de huit saisons.",
    context:
      "Le surnom « Silver Arrows » (Flèches d'argent) vient des Mercedes de l'entre-deux-guerres. Mercedes l'a repris en F1, notamment pendant sa série de titres entre 2014 et 2021.",
    rarity: "epic",
    motif: "trophy",
    tags: ["Mercedes", "Livrée"],
  },
  {
    id: "toyota-budget",
    title: "Le Budget Toyota",
    subject: "Toyota",
    description:
      "Le plus gros budget du paddock, zéro victoire, et une usine à excuses qui tournait à plein régime.",
    context:
      "Entre 2002 et 2009, Toyota a engagé en F1 des moyens considérables avec des résultats très inférieurs aux attentes, sans aucune victoire en Grand Prix. La communauté en a fait un classique de l'humour F1.",
    rarity: "epic",
    motif: "money",
    tags: ["Toyota", "Budget"],
  },
  {
    id: "honda-earth-car",
    title: "The Earth Car",
    subject: "Honda",
    description:
      "Une monoplace décorée de la planète entière pour promouvoir l'écologie, et qui mettait tellement de temps à avancer qu'on pouvait la voir tourner.",
    context:
      "En 2007, Honda a couru avec une livrée représentant la Terre, sans sponsor principal, pour sensibliser à l'environnement. La RA107 s'est révélée peu performante et la livrée est devenue culte.",
    rarity: "epic",
    motif: "engine",
    tags: ["Honda", "Livrée", "2007"],
  },
  {
    id: "kubica-2008",
    title: "Kubica À Montréal",
    subject: "Robert Kubica",
    quote: "Première victoire.",
    description:
      "Une victoire polonaise, une BMW Sauber propre, et un retour un an plus tard sur le lieu d'un accident terrible. Le destin n'a pas été tendre, le pilote a été immense.",
    context:
      "Grand Prix du Canada 2008 : Robert Kubica remporte sa première victoire en F1 avec BMW Sauber. Un an plus tôt, il avait été victime d'un très violent accident à Indianapolis et avait manqué une course.",
    rarity: "epic",
    motif: "trophy",
    tags: ["Robert Kubica", "BMW Sauber", "2008"],
  },
  {
    id: "pink-mercedes",
    title: "Pink Mercedes",
    subject: "Racing Point",
    description:
      "Une voiture rose, un ADN argentin et des ingénieurs qui jurent n'avoir jamais regardé la voiture voisine.",
    context:
      "En 2020, la Racing Point RP20 a été surnommée « Pink Mercedes » en raison de sa ressemblance avec la Mercedes de la saison précédente. L'écurie a été pénalisée pour des pièces non conformes.",
    rarity: "epic",
    motif: "grid",
    tags: ["Racing Point", "2020"],
  },
  {
    id: "track-limits",
    title: "Track Limits",
    subject: "La FIA",
    description:
      "Une règle aussi claire que la définition du mot « légèrement hors piste » dans un débat de voisinage.",
    context:
      "Le respect des limites de piste et des vibreurs a régulièrement donné lieu à des tours annulés et des pénalités, notamment sur des circuits comme l'Autriche et Bahreïn. Le sujet revient à chaque week-end.",
    rarity: "epic",
    motif: "flag",
    tags: ["FIA", "Réglementation"],
  },
  {
    id: "yuki-radio",
    title: "Yuki On Air",
    subject: "Yuki Tsunoda",
    description:
      "Un pilote qui a deux volumes : silence et tempête. La liaison radio n'a jamais été conçue pour autant de passion.",
    context:
      "Yuki Tsunoda est connu pour ses réactions radio très expressives en course. Ses échanges sont devenus un rendez-vous attendu des fans, qui saluent son intensité.",
    rarity: "epic",
    motif: "radio",
    tags: ["Yuki Tsunoda", "Racing Bulls"],
  },
  {
    id: "leclerc-monaco-curse",
    title: "La Malédiction De Monaco",
    subject: "Charles Leclerc",
    description:
      "Un pilote monégasque, une piste à domicile, et une liste d'incidents plus longue que le tunnel du Loews.",
    context:
      "Charles Leclerc a enchaîné les déceptions à domicile à Monaco avant de s'imposer finalement en 2024. La série a nourri de nombreux mèmes et beaucoup de compassion.",
    rarity: "epic",
    motif: "helmet",
    tags: ["Charles Leclerc", "Monaco"],
  },
  {
    id: "russell-sakhir-2020",
    title: "Sakhir 2020",
    subject: "George Russell",
    description:
      "Le remplacement de rêve, un départ parfait, puis un arrêt au stand qui a transformé un conte de fées en une réunion de crise.",
    context:
      "Grand Prix de Sakhir 2020 : George Russell remplace Lewis Hamilton chez Mercedes, mène la course avant une confusion de pneus dans les stands et termine neuvième. Un dimanche resté mythique.",
    rarity: "epic",
    motif: "pitstop",
    tags: ["George Russell", "Mercedes", "2020"],
  },
  {
    id: "las-vegas-manhole",
    title: "Las Vegas Manhole",
    subject: "Las Vegas Grand Prix",
    description:
      "Une plaque d'égout a réussi là où beaucoup échouent : arrêter une séance de F1 en trois secondes.",
    context:
      "Lors des essais libres du Grand Prix de Las Vegas 2023, un couvercle de regard endommage plusieurs monoplaces et provoque l'interruption de la séance. La piste est réparée et les essais reprennent plus tard dans la nuit.",
    rarity: "epic",
    motif: "crash",
    tags: ["Las Vegas", "2023"],
  },
  {
    id: "monza-2021",
    title: "Monza 2021",
    subject: "Max Verstappen",
    description:
      "Une chicane, deux prétendants au titre, et une voiture garée sur une autre. Les commissaires ont eu du travail.",
    context:
      "Grand Prix d'Italie 2021 : Max Verstappen et Lewis Hamilton se touchent à la chicane, la Red Bull passe par-dessus la Mercedes. Les deux pilotes abandonnent et le halo joue de nouveau un rôle protecteur.",
    rarity: "epic",
    motif: "crash",
    tags: ["Max Verstappen", "Lewis Hamilton", "2021"],
  },
  {
    id: "spa-2021",
    title: "Spa 2021",
    subject: "Belgian Grand Prix",
    description:
      "Deux tours derrière la voiture de sécurité, des demi-points, et probablement la séance de pêche la mieux payée de l'histoire.",
    context:
      "Grand Prix de Belgique 2021 : les conditions météo empêchent la course de se dérouler normalement. Deux tours sont effectués derrière la voiture de sécurité, des demi-points sont attribués et le public critique la décision.",
    rarity: "epic",
    motif: "rain",
    tags: ["Spa", "2021", "Météo"],
  },
  {
    id: "piquet-monaco-bicycle",
    title: "Un Vélo Dans Un Salon",
    subject: "Nelson Piquet",
    description:
      "La meilleure description jamais trouvée pour expliquer Monaco à quelqu'un qui n'a jamais conduit sur un circuit urbain.",
    context:
      "Citation attribuée à Nelson Piquet, qui comparait le pilotage à Monaco à une promenade de vélo dans un salon. Elle est régulièrement reprise pour évoquer la difficulté du tracé.",
    rarity: "epic",
    motif: "helmet",
    tags: ["Nelson Piquet", "Monaco"],
  },
  {
    id: "fangio-1957",
    title: "Fangio, 46 Ans, Nürburgring",
    subject: "Juan Manuel Fangio",
    description:
      "À 46 ans, il signe l'une des remontées les plus légendaires. Les jeunes pilotes avaient encore mal aux genoux.",
    context:
      "Grand Prix d'Allemagne 1957 : Juan Manuel Fangio s'arrête tôt, repart avec un retard important et revient battre ses rivaux sur le Nürburgring. Cette course est considérée comme l'un des plus grands exploits de l'histoire de la F1.",
    rarity: "epic",
    motif: "trophy",
    tags: ["Juan Manuel Fangio", "1957"],
  },
  {
    id: "gilles-villeneuve",
    title: "Le Duel De Dijon",
    subject: "Gilles Villeneuve",
    description:
      "Deux voitures côte à côte, des étincelles, et une amitié qui sort renforcée d'une bataille de roues.",
    context:
      "Grand Prix de France 1979 à Dijon : Gilles Villeneuve et René Arnoux se livrent un duel resté célèbre pour la lutte roue contre roue dans les derniers tours. Villeneuve s'impose.",
    rarity: "epic",
    motif: "helmet",
    tags: ["Gilles Villeneuve", "Ferrari", "1979"],
  },
  {
    id: "jackie-stewart-safety",
    title: "Stewart Et La Sécurité",
    subject: "Jackie Stewart",
    description:
      "Il s'est battu pour des barrières, des harnais et des médecins. Le sport lui doit plus de vies que de trophées.",
    context:
      "Triple champion du monde, Jackie Stewart a milité pour la sécurité en F1, notamment en refusant de courir sur certains circuits dangereux. Son engagement a contribué à faire évoluer les standards de sécurité du sport.",
    rarity: "epic",
    motif: "flag",
    tags: ["Jackie Stewart", "Sécurité"],
  },
  {
    id: "team-radio-bingo",
    title: "Team Radio Bingo",
    subject: "La F1",
    description:
      "Une grille de bingo avec « box box », « tyres are gone » et « track limits ». Remplir la carte en un seul Grand Prix est un exploit.",
    context:
      "Jeu inventé par les fans consistant à cocher les phrases radio les plus récurrentes d'un week-end de course. Il illustre la standardisation du vocabulaire des équipes.",
    rarity: "epic",
    motif: "radio",
    tags: ["F1", "Radio"],
  },
  {
    id: "bono-my-tyres",
    title: "Bono, My Tyres Are Gone",
    subject: "Lewis Hamilton",
    quote: "Bono, my tyres are gone.",
    description:
      "Une plainte déposée officiellement auprès du mur Mercedes, avec accusé de réception mais sans changement de pneus.",
    context:
      "Message radio récurrent de Lewis Hamilton à son ingénieur Peter Bonnington pour signaler la dégradation de ses pneus, devenu un incontournable de la communauté.",
    rarity: "rare",
    motif: "tyre",
    tags: ["Lewis Hamilton", "Mercedes"],
  },
  {
    id: "felipe-baby",
    title: "Felipe Baby",
    subject: "Felipe Massa",
    quote: "Felipe baby, stay cool.",
    description:
      "La seule personne capable de parler à un pilote de F1 comme à un bébé et de rester dans l'histoire pour ça.",
    context:
      "Message radio de Rob Smedley à Felipe Massa chez Ferrari, devenu culte pour son ton protecteur et son calme absolu.",
    rarity: "rare",
    motif: "radio",
    tags: ["Felipe Massa", "Ferrari"],
  },
  {
    id: "get-in-there-lewis",
    title: "Get In There, Lewis",
    subject: "Peter Bonnington",
    quote: "Get in there, Lewis!",
    description:
      "Le cri de joie d'un ingénieur qui a plus vibré que la moitié du paddock réunie.",
    context:
      "Exclamation de Peter Bonnington à l'arrivée de plusieurs victoires de Lewis Hamilton. Elle est devenue le fond sonore des moments forts du duo chez Mercedes.",
    rarity: "rare",
    motif: "radio",
    tags: ["Lewis Hamilton", "Mercedes"],
  },
  {
    id: "murray-walker",
    title: "Unless I'm Very Much Mistaken",
    subject: "Murray Walker",
    quote: "Unless I'm very much mistaken.",
    description:
      "Une formule magique qui garantissait à peu près toujours que le commentateur se trompait dans les trois secondes.",
    context:
      "Tic de langage de Murray Walker, voix légendaire de la F1 à la télévision britannique. Ses lapsus et exclamations ont marqué des générations de fans.",
    rarity: "rare",
    motif: "radio",
    tags: ["Murray Walker", "Commentaire"],
  },
  {
    id: "kimi-ice-cream",
    title: "Kimi Et La Glace",
    subject: "Kimi Räikkönen",
    description:
      "Pendant que le monde s'agite, Kimi gère le plus important : trouver une glace et rester parfaitement immobile.",
    context:
      "Kimi Räikkönen a été filmé en train de manger une glace pendant une interruption de séance. L'image, parfaitement fidèle à son personnage, est devenue virale.",
    rarity: "rare",
    motif: "podium",
    tags: ["Kimi Räikkönen"],
  },
  {
    id: "smooth-operator",
    title: "Smooth Operator",
    subject: "Carlos Sainz",
    quote: "Smooth operator.",
    description:
      "Un pilotage si propre qu'on se demande s'il a signé un contrat avec les vibreurs.",
    context:
      "Surnom de Carlos Sainz, repris par ses fans et par les médias, en référence à sa conduite fluide et à la chanson du même nom.",
    rarity: "rare",
    motif: "radio",
    tags: ["Carlos Sainz", "Williams"],
  },
  {
    id: "bottas-porridge",
    title: "Porridge Power",
    subject: "Valtteri Bottas",
    description:
      "Un petit-déjeuner d'avoine, un physique de triathlète, et une communauté qui a décidé d'en faire un art de vivre.",
    context:
      "Valtteri Bottas partageait régulièrement ses petits-déjeuners à base de porridge sur les réseaux sociaux. Les fans en ont fait un mème récurrent.",
    rarity: "rare",
    motif: "podium",
    tags: ["Valtteri Bottas"],
  },
  {
    id: "ocon-hungary-win",
    title: "Ocon, Hongrie 2021",
    subject: "Esteban Ocon",
    description:
      "Une victoire française au bout d'un chaos total, célébrée comme si la France avait gagné la Coupe du monde.",
    context:
      "Grand Prix de Hongrie 2021 : Esteban Ocon remporte sa première victoire en F1 avec Alpine, dans une course marquée par un carambolage au départ et une stratégie audacieuse.",
    rarity: "rare",
    motif: "trophy",
    tags: ["Esteban Ocon", "Alpine", "2021"],
  },
  {
    id: "stroll-pole-wet",
    title: "La Pole Sous La Pluie",
    subject: "Lance Stroll",
    description:
      "Le jour où les pronostics ont pris l'eau en même temps que la piste.",
    context:
      "Qualifications du Grand Prix de Turquie 2020 : Lance Stroll décroche la pole position sur une piste humide, sa première en F1.",
    rarity: "rare",
    motif: "rain",
    tags: ["Lance Stroll", "Aston Martin", "2020"],
  },
  {
    id: "perez-street-king",
    title: "King Of The Streets",
    subject: "Sergio Pérez",
    description:
      "Sur circuit urbain, il devient soudainement impossible à déloger. Les murs le reconnaissent comme l'un des leurs.",
    context:
      "Sergio Pérez s'est illustré sur plusieurs circuits urbains, avec des victoires à Bakou, Singapour et Djeddah. Son aisance sur les tracés étroits lui a valu ce surnom.",
    rarity: "rare",
    motif: "tyre",
    tags: ["Sergio Pérez", "Red Bull"],
  },
  {
    id: "max-late-braking",
    title: "Late Braking Specialist",
    subject: "Max Verstappen",
    description:
      "Un freinage si tardif que les commissaires vérifient parfois s'il n'a pas oublié la pédale.",
    context:
      "Max Verstappen est réputé pour ses freinages très tardifs et ses dépassements à l'extérieur, une signature de son pilotage saluée par les observateurs.",
    rarity: "rare",
    motif: "helmet",
    tags: ["Max Verstappen", "Red Bull"],
  },
  {
    id: "mansell-1992",
    title: "Mansell 1992",
    subject: "Nigel Mansell",
    description:
      "Neuf victoires, un titre, et un public britannique en état d'éruption permanent.",
    context:
      "Nigel Mansell remporte le titre mondial 1992 avec Williams-Renault après une saison dominante. Sa popularité au Royaume-Uni était immense.",
    rarity: "rare",
    motif: "trophy",
    tags: ["Nigel Mansell", "Williams", "1992"],
  },
  {
    id: "damon-hill-1996",
    title: "Damon Hill 1996",
    subject: "Damon Hill",
    description:
      "Champion à 36 ans, avec le nom d'une légende et la patience d'un saint.",
    context:
      "Damon Hill remporte le titre mondial 1996 avec Williams à l'âge de 36 ans, après plusieurs saisons de lutte face à Michael Schumacher.",
    rarity: "rare",
    motif: "trophy",
    tags: ["Damon Hill", "Williams", "1996"],
  },
  {
    id: "ascari-1952",
    title: "Ascari 1952",
    subject: "Alberto Ascari",
    description:
      "Une domination telle que les autres pilotes devaient se demander s'ils couraient dans la même catégorie.",
    context:
      "Alberto Ascari a dominé le championnat 1952 avec Ferrari, remportant six des huit Grands Prix de la saison. Il conserve son titre en 1953.",
    rarity: "rare",
    motif: "helmet",
    tags: ["Alberto Ascari", "Ferrari", "1952"],
  },
  {
    id: "moss-1961",
    title: "Stirling Moss, Monaco 1961",
    subject: "Stirling Moss",
    description:
      "Le plus grand pilote sans titre mondial, capable de gagner là où sa voiture n'aurait jamais dû le faire.",
    context:
      "Stirling Moss remporte le Grand Prix de Monaco 1961 au volant d'une Lotus-Climax privée, face aux Ferrari plus puissantes. Il est souvent cité comme le meilleur pilote à n'avoir jamais été champion du monde.",
    rarity: "rare",
    motif: "helmet",
    tags: ["Stirling Moss", "Lotus", "1961"],
  },
  {
    id: "clark-1963",
    title: "Jim Clark 1963",
    subject: "Jim Clark",
    description:
      "Un Écossais discret, une Lotus verte, et un talent qui semblait venir d'une autre planète.",
    context:
      "Jim Clark remporte le titre mondial 1963 avec Lotus, signant sept victoires en dix courses. Il est considéré comme l'un des plus grands pilotes de l'histoire.",
    rarity: "rare",
    motif: "helmet",
    tags: ["Jim Clark", "Lotus", "1963"],
  },
  {
    id: "prost-1993",
    title: "Prost, Le Professeur",
    subject: "Alain Prost",
    description:
      "Le professeur n'expliquait pas ses calculs, il les transformait en quatrième titre mondial.",
    context:
      "Alain Prost remporte son quatrième titre mondial en 1993 avec Williams, avant de se retirer de la compétition. Son sens de la course lui a valu le surnom de « Professeur ».",
    rarity: "rare",
    motif: "trophy",
    tags: ["Alain Prost", "Williams", "1993"],
  },
  {
    id: "alonso-2006",
    title: "Alonso, Le Doublé",
    subject: "Fernando Alonso",
    description:
      "Deux titres de suite face à Schumacher : le genre de CV qui calme immédiatement une conversation.",
    context:
      "Fernando Alonso remporte les titres mondiaux 2005 et 2006 avec Renault, mettant fin à la série de titres de Michael Schumacher. Il devient alors le plus jeune double champion du monde de l'histoire.",
    rarity: "rare",
    motif: "trophy",
    tags: ["Fernando Alonso", "Renault"],
  },
  {
    id: "hamilton-2008",
    title: "Hamilton 2008",
    subject: "Lewis Hamilton",
    description:
      "Un titre arraché dans le dernier virage de la dernière course. Les cardiologues britanniques s'en souviennent encore.",
    context:
      "Lewis Hamilton remporte son premier titre mondial au Grand Prix du Brésil 2008, en dépassant Timo Glock dans le dernier tour. Il devient le plus jeune champion du monde de l'époque.",
    rarity: "rare",
    motif: "trophy",
    tags: ["Lewis Hamilton", "McLaren", "2008"],
  },
  {
    id: "vettel-2010",
    title: "Vettel 2010",
    subject: "Sebastian Vettel",
    description:
      "Quatre titres consécutifs, un doigt levé, et une Red Bull qui semblait collée au bitume.",
    context:
      "Sebastian Vettel décroche en 2010 son premier titre mondial avec Red Bull, devenant le plus jeune champion du monde de l'histoire. Il enchaîne avec les titres 2011, 2012 et 2013.",
    rarity: "rare",
    motif: "trophy",
    tags: ["Sebastian Vettel", "Red Bull"],
  },
  {
    id: "button-2009",
    title: "Brawn GP 2009",
    subject: "Jenson Button",
    description:
      "Une équipe sauvée in extremis, une double diffuser, et un titre qui a fait pleurer toute l'usine.",
    context:
      "Née du rachat de Honda par Ross Brawn, Brawn GP remporte les titres pilotes et constructeurs 2009 avec Jenson Button, dès sa première saison. L'une des plus grandes histoires de la F1.",
    rarity: "rare",
    motif: "trophy",
    tags: ["Jenson Button", "Brawn GP", "2009"],
  },
  {
    id: "kimi-2007",
    title: "Kimi 2007",
    subject: "Kimi Räikkönen",
    description:
      "Un titre arraché à la dernière course, célébré avec autant d'enthousiasme qu'un lundi matin.",
    context:
      "Kimi Räikkönen remporte le titre mondial 2007 avec Ferrari lors de la dernière manche au Brésil, en profitant des difficultés de ses rivaux. Il devient champion du monde pour la première fois.",
    rarity: "rare",
    motif: "trophy",
    tags: ["Kimi Räikkönen", "Ferrari", "2007"],
  },
  {
    id: "alonso-2012-miracle",
    title: "Le Miracle De 2012",
    subject: "Fernando Alonso",
    description:
      "Une Ferrari qui n'était pas la plus rapide, un pilote qui refusait de l'admettre, et une finale à la dernière course.",
    context:
      "En 2012, Fernando Alonso lutte pour le titre jusqu'à la dernière manche au Brésil avec une Ferrari souvent inférieure aux Red Bull. Il termine à trois points de Sebastian Vettel.",
    rarity: "rare",
    motif: "helmet",
    tags: ["Fernando Alonso", "Ferrari", "2012"],
  },
  {
    id: "williams-1992",
    title: "Williams FW14B",
    subject: "Williams",
    description:
      "Une voiture si avancée que la concurrence a probablement pensé à déposer une réclamation contre la physique.",
    context:
      "La Williams-Renault FW14B de 1992, dotée de suspensions actives, a dominé la saison et permis à Nigel Mansell de remporter le titre. Elle est considérée comme l'une des monoplaces les plus abouties de l'histoire.",
    rarity: "rare",
    motif: "grid",
    tags: ["Williams", "1992", "Technique"],
  },
  {
    id: "ferrari-f2004",
    title: "Ferrari F2004",
    subject: "Ferrari",
    description:
      "Quinze victoires en dix-huit courses. À ce niveau, ce n'est plus une saison, c'est une démonstration.",
    context:
      "La Ferrari F2004 a remporté quinze des dix-huit Grands Prix de la saison 2004, permettant à Michael Schumacher de décrocher son septième titre mondial.",
    rarity: "rare",
    motif: "grid",
    tags: ["Ferrari", "2004", "Michael Schumacher"],
  },
  {
    id: "redbull-rb19",
    title: "Red Bull RB19",
    subject: "Red Bull",
    description:
      "Vingt-et-une victoires sur vingt-deux courses. Les autres équipes ont surtout appris à compter.",
    context:
      "La Red Bull RB19 a dominé la saison 2023 avec vingt-et-une victoires en vingt-deux Grands Prix, dont dix-neuf pour Max Verstappen. C'est l'une des saisons les plus dominantes de l'histoire.",
    rarity: "rare",
    motif: "grid",
    tags: ["Red Bull", "2023", "Max Verstappen"],
  },
  {
    id: "mclaren-1988",
    title: "McLaren MP4/4",
    subject: "McLaren",
    description:
      "Seize courses, quinze victoires, et deux coéquipiers qui se détestaient suffisamment pour tout gagner.",
    context:
      "La McLaren-Honda MP4/4 a remporté quinze des seize courses de la saison 1988 avec Ayrton Senna et Alain Prost. Elle est souvent citée comme la monoplace la plus dominante de l'histoire.",
    rarity: "rare",
    motif: "grid",
    tags: ["McLaren", "1988", "Ayrton Senna"],
  },
  {
    id: "he-pushed-me-off",
    title: "He Pushed Me Off",
    subject: "La F1",
    quote: "He pushed me off the track!",
    description:
      "Une phrase disponible dans toutes les langues, pour tous les circuits, à destination de toutes les directions de course.",
    context:
      "Réplique récurrente des pilotes à la radio après un contact ou une sortie de piste, devenue un classique des discussions entre fans sur les responsabilités.",
    rarity: "rare",
    motif: "radio",
    tags: ["Radio", "Course"],
  },
  {
    id: "i-am-stupid",
    title: "I Am Stupid",
    subject: "Charles Leclerc",
    quote: "I am stupid.",
    description:
      "L'autocritique la plus rapide du paddock, livrée avant même que les commissaires aient ouvert leur dossier.",
    context:
      "Réplique d'auto-dérision de Charles Leclerc à la radio après une erreur en piste, devenue un mème apprécié pour son honnêteté.",
    rarity: "rare",
    motif: "radio",
    tags: ["Charles Leclerc", "Ferrari"],
  },
  {
    id: "strategy-disaster",
    title: "Strategy Disaster",
    subject: "La F1",
    description:
      "Un choix de pneus décidé avec la confiance d'un chef étoilé et le résultat d'un restaurant qui ferme à 20 h.",
    context:
      "Blague communautaire sur les stratégies de course qui semblent incompréhensibles de l'extérieur, notamment lors des changements de météo. Chaque équipe a connu son lot de mauvais choix.",
    rarity: "rare",
    motif: "strategy",
    tags: ["Stratégie", "Course"],
  },
  {
    id: "us-gp-2005",
    title: "Six Voitures À Indianapolis",
    subject: "Indianapolis",
    description:
      "Une course de Formule 1 avec six voitures au départ, et un public qui a découvert une nouvelle définition du mot « spectacle ».",
    context:
      "Grand Prix des États-Unis 2005 : les pneus Michelin ayant été jugés dangereux dans le virage bancaire, les écuries concernées ne prennent pas le départ. Seules six voitures, chaussées de Bridgestone, disputent la course, remportée par Michael Schumacher.",
    rarity: "rare",
    motif: "flag",
    tags: ["Indianapolis", "2005"],
  },
  {
    id: "rascasse-2006",
    title: "Rascasse 2006",
    subject: "Michael Schumacher",
    description:
      "Un pilote garé dans l'épingle, un tour de qualification gâché, et une explication qui n'a convaincu personne.",
    context:
      "Qualifications du Grand Prix de Monaco 2006 : Michael Schumacher s'immobilise à la Rascasse lors de son dernier tour rapide, empêchant ses rivaux d'améliorer. Les commissaires le sanctionnent et il part dernier.",
    rarity: "rare",
    motif: "crash",
    tags: ["Michael Schumacher", "Monaco", "2006"],
  },
  {
    id: "drs-train",
    title: "DRS Train",
    subject: "La F1",
    description:
      "Un wagon de monoplaces qui se suivent à une seconde, tous incapables de dépasser, tous convaincus d'en être capables.",
    context:
      "Le DRS (Drag Reduction System) ouvre l'aileron arrière dans les zones prévues pour faciliter les dépassements. Lorsque plusieurs voitures se suivent à moins d'une seconde, elles forment un « DRS train » où chacune reste bloquée derrière la précédente.",
    rarity: "uncommon",
    motif: "drs",
    tags: ["DRS", "Aérodynamique"],
  },
  {
    id: "blue-flags",
    title: "Blue Flags",
    subject: "La F1",
    description:
      "Le drapeau qui signifie « laisse passer » et que tout le monde interprète comme « finis ta course en premier ».",
    context:
      "Les drapeaux bleus signalent à un pilote attardé qu'il doit laisser passer une voiture plus rapide. Les retardataires qui résistent sont sanctionnés, ce qui alimente régulièrement les radios.",
    rarity: "uncommon",
    motif: "flag",
    tags: ["Drapeaux", "Réglementation"],
  },
  {
    id: "tyre-degradation",
    title: "Tyre Degradation",
    subject: "Pirelli",
    description:
      "Un pneu qui aime tellement la piste qu'il refuse de la quitter, tout en devenant inutilisable.",
    context:
      "La dégradation des pneus désigne la perte de performance d'un pneumatique avec l'usure et la température. Elle conditionne les stratégies d'arrêt et nourrit de nombreuses discussions entre ingénieurs et pilotes.",
    rarity: "uncommon",
    motif: "tyre",
    tags: ["Pneus", "Pirelli"],
  },
  {
    id: "pit-stop-001",
    title: "0,01 Seconde Trop Tard",
    subject: "Les mécaniciens",
    description:
      "Un arrêt de deux secondes, un écrou récalcitrant, et une équipe entière qui repense à ce geste pendant six mois.",
    context:
      "Les arrêts au stand modernes descendent sous les deux secondes. La moindre hésitation sur un écrou peut coûter plusieurs places et devenir le sujet principal du week-end.",
    rarity: "uncommon",
    motif: "pitstop",
    tags: ["Pit stop", "Mécanique"],
  },
  {
    id: "safety-car-intern",
    title: "Safety Car, Stagiaire",
    subject: "La Safety Car",
    description:
      "Une voiture de sécurité qui roule parfois trop lentement, parfois trop vite, et qui a toujours l'air de sortir d'un stage non rémunéré.",
    context:
      "La voiture de sécurité neutralise la course en cas d'incident. Sa vitesse, ses trajectoires et le moment de son déploiement font l'objet de critiques récurrentes de la part des pilotes et des fans.",
    rarity: "uncommon",
    motif: "safetycar",
    tags: ["Safety Car", "Course"],
  },
  {
    id: "friday-then",
    title: "It's Friday Then",
    subject: "Lando Norris",
    quote: "It's Friday then.",
    description:
      "Un pilote qui publie des vidéos de danse le vendredi, et un paddock qui attend désormais ça plus que les essais libres.",
    context:
      "Lando Norris publie régulièrement des vidéos humoristiques sur les réseaux sociaux, notamment autour du vendredi et de la chanson associée. Sa personnalité en ligne a élargi son public.",
    rarity: "uncommon",
    motif: "calendar",
    tags: ["Lando Norris", "McLaren"],
  },
  {
    id: "ice-cold",
    title: "Ice Cold",
    subject: "Oscar Piastri",
    description:
      "Un rookie qui célèbre une victoire comme on valide un formulaire administratif. L'émotion suivra peut-être en 2031.",
    context:
      "Oscar Piastri est réputé pour son calme et son ton posé, y compris dans les moments importants. Son attitude a rapidement séduit les fans et lui a valu ce surnom.",
    rarity: "uncommon",
    motif: "helmet",
    tags: ["Oscar Piastri", "McLaren"],
  },
  {
    id: "russell-rage",
    title: "Russell Rage",
    subject: "George Russell",
    description:
      "Une radio d'habitude si polie qu'on attend encore la première insulte. Quand elle arrive, le paddock vérifie l'heure.",
    context:
      "George Russell est connu pour ses messages radio très réfléchis, mais aussi pour des moments de frustration plus directs en course. Le contraste amuse la communauté.",
    rarity: "uncommon",
    motif: "radio",
    tags: ["George Russell", "Mercedes"],
  },
  {
    id: "crashtor",
    title: "Crashtor",
    subject: "Pastor Maldonado",
    description:
      "Un surnom affectueux pour un pilote qui a probablement fait plus pour le budget des réparations que pour celui des trophées.",
    context:
      "Surnom donné par la communauté à Pastor Maldonado, en raison de ses nombreux accidents en F1, malgré sa victoire au Grand Prix d'Espagne 2012.",
    rarity: "uncommon",
    motif: "crash",
    tags: ["Pastor Maldonado"],
  },
  {
    id: "grosjean-first-lap",
    title: "Premier Tour, Grosjean",
    subject: "Romain Grosjean",
    description:
      "Un pilote qui commence sa course avec l'agressivité de quelqu'un qui a oublié d'appuyer sur le bouton pause après le départ.",
    context:
      "Romain Grosjean a connu plusieurs incidents au départ de courses durant sa carrière, notamment en début de saison 2012. Il a ensuite façonné une image de pilote rapide mais souvent impliqué dans les contacts du premier tour.",
    rarity: "uncommon",
    motif: "crash",
    tags: ["Romain Grosjean"],
  },
  {
    id: "kimi-champagne",
    title: "Champagne Problems",
    subject: "Kimi Räikkönen",
    description:
      "Le seul pilote pour qui un podium est surtout une occasion manquée de rentrer plus tôt à l'hôtel.",
    context:
      "Kimi Räikkönen a souvent affiché une indifférence amusée face aux célébrations de podium, nourrissant de nombreux mèmes sur son flegme.",
    rarity: "uncommon",
    motif: "podium",
    tags: ["Kimi Räikkönen"],
  },
  {
    id: "vettel-finger",
    title: "The Finger",
    subject: "Sebastian Vettel",
    description:
      "Un doigt levé qui a célébré quatre titres et déclenché autant d'exaspération chez les rivaux que d'admiration chez les fans.",
    context:
      "Sebastian Vettel célébrait ses victoires en levant l'index, un geste devenu sa signature durant sa série de titres avec Red Bull. Il a aussi été tourné en dérision par ses adversaires.",
    rarity: "uncommon",
    motif: "podium",
    tags: ["Sebastian Vettel", "Red Bull"],
  },
  {
    id: "ricciardo-smile",
    title: "That Smile",
    subject: "Daniel Ricciardo",
    description:
      "Dix-huitième au classement, moteur en feu, mais sourire de mannequin pour la caméra. Le contrat d'image est sauf.",
    context:
      "Daniel Ricciardo est célèbre pour son enthousiasme et son sourire constant, même dans les moments difficiles. Sa personnalité a fait de lui l'un des pilotes les plus populaires du paddock.",
    rarity: "uncommon",
    motif: "helmet",
    tags: ["Daniel Ricciardo"],
  },
  {
    id: "toto-headset",
    title: "Toto's Headset",
    subject: "Toto Wolff",
    description:
      "Un casque audio qui a entendu plus de stratégies, de crises et de soupirs que la plupart des murs d'équipe réunis.",
    context:
      "Toto Wolff, directeur de Mercedes, est souvent vu avec son casque de communication sur le muret. Ses réactions et ses radios sont devenues des incontournables des retransmissions.",
    rarity: "uncommon",
    motif: "radio",
    tags: ["Toto Wolff", "Mercedes"],
  },
  {
    id: "christian-smile",
    title: "The Horner Smile",
    subject: "Christian Horner",
    description:
      "Un sourire qui peut signifier « belle course » ou « nous avons encore trouvé une faille dans le règlement ».",
    context:
      "Christian Horner, directeur de Red Bull, est une figure médiatique majeure du paddock. Ses interviews et ses réactions après les courses sont très suivies par les fans.",
    rarity: "uncommon",
    motif: "radio",
    tags: ["Christian Horner", "Red Bull"],
  },
  {
    id: "grid-penalty",
    title: "Grid Penalty",
    subject: "La F1",
    description:
      "La loterie administrative où un moteur neuf te fait reculer plus vite que tu n'avances.",
    context:
      "Les pénalités de grille sanctionnent notamment le dépassement du quota de pièces moteur ou des infractions techniques. Elles peuvent faire reculer un pilote de plusieurs places avant même le départ.",
    rarity: "uncommon",
    motif: "grid",
    tags: ["Pénalités", "Moteur"],
  },
  {
    id: "engine-penalty",
    title: "Engine Penalty Bingo",
    subject: "La F1",
    description:
      "Un changement de moteur, et soudain votre week-end commence à la dixième place du classement de la conférence de presse.",
    context:
      "Chaque pilote dispose d'un quota de moteurs et de composants par saison. Le dépassement entraîne des pénalités de grille, un sujet récurrent chez les motoristes moins fiables.",
    rarity: "uncommon",
    motif: "engine",
    tags: ["Moteur", "Pénalités"],
  },
  {
    id: "undercut",
    title: "The Undercut",
    subject: "La F1",
    description:
      "S'arrêter plus tôt pour ressortir devant, une manœuvre aussi satisfaisante qu'un passage devant tout le monde à la boulangerie.",
    context:
      "L'undercut consiste à s'arrêter aux stands avant un rival pour profiter de pneus neufs et ressortir devant lui après son propre arrêt. C'est une arme stratégique classique.",
    rarity: "uncommon",
    motif: "strategy",
    tags: ["Stratégie", "Pit stop"],
  },
  {
    id: "overcut",
    title: "The Overcut",
    subject: "La F1",
    description:
      "Rester en piste plus longtemps et laisser les autres se piéger tout seuls. La stratégie du patient, ou du chanceux.",
    context:
      "L'overcut consiste à retarder son arrêt au stand pour gagner du temps avec des pneus encore performants pendant que ses rivaux perdent du temps dans la voie des stands ou dans le trafic.",
    rarity: "uncommon",
    motif: "strategy",
    tags: ["Stratégie", "Pit stop"],
  },
  {
    id: "dirty-air",
    title: "Dirty Air",
    subject: "La F1",
    description:
      "L'air sale, ou pourquoi votre voiture devient soudainement une savonnette dès qu'elle approche une autre.",
    context:
      "Les monoplaces génèrent des turbulences derrière elles, ce qui réduit l'appui aérodynamique de la voiture qui suit. Cette « dirty air » complique les dépassements et a motivé plusieurs évolutions du règlement technique.",
    rarity: "uncommon",
    motif: "drs",
    tags: ["Aérodynamique"],
  },
  {
    id: "slipstream",
    title: "Slipstream",
    subject: "La F1",
    description:
      "La seule situation où coller quelqu'un de trop près est officiellement autorisé, encouragé et récompensé.",
    context:
      "L'aspiration (slipstream) permet à une voiture de gagner de la vitesse en se plaçant dans le sillage d'une autre. Elle est utilisée pour préparer un dépassement, notamment sur les longues lignes droites.",
    rarity: "uncommon",
    motif: "drs",
    tags: ["Aérodynamique"],
  },
  {
    id: "deleted-lap",
    title: "Lap Deleted",
    subject: "La direction de course",
    description:
      "Votre meilleur tour vient d'être annulé pour un demi-centimètre de vibreur. La physique vous remercie.",
    context:
      "Un tour peut être annulé si le pilote dépasse les limites de piste. La suppression des temps est annoncée en course et peut faire perdre une pole ou une place sur la grille.",
    rarity: "uncommon",
    motif: "flag",
    tags: ["Réglementation", "Qualifications"],
  },
  {
    id: "q1-traffic",
    title: "Q1 Traffic",
    subject: "La F1",
    description:
      "Dix-huit voitures qui cherchent toutes le même espace libre, comme un parking un samedi après-midi.",
    context:
      "En qualifications, les pilotes cherchent un tour clair et ralentissent parfois pour se créer de l'espace. Cela provoque des embouteillages et des incidents, surtout en Q1.",
    rarity: "uncommon",
    motif: "grid",
    tags: ["Qualifications"],
  },
  {
    id: "pit-lane-speeding",
    title: "Pit Lane Speeding",
    subject: "La F1",
    description:
      "Un radar, une limitation à 80 km/h, et un pilote qui découvre les joies du permis à points en pleine course.",
    context:
      "La vitesse dans la voie des stands est strictement limitée pour protéger les mécaniciens. Un dépassement entraîne une pénalité, généralement un drive-through ou un stop-and-go.",
    rarity: "uncommon",
    motif: "pitstop",
    tags: ["Pit lane", "Pénalités"],
  },
  {
    id: "unsafe-release",
    title: "Unsafe Release",
    subject: "Les mécaniciens",
    description:
      "Une voiture relâchée dans la voie des stands avant que la voie soit libre. Le genre de raccourci qui ne fait gagner du temps qu'aux commissaires.",
    context:
      "Une unsafe release survient lorsqu'une voiture est relâchée des stands dans une situation dangereuse, par exemple devant une autre voiture. L'équipe est sanctionnée.",
    rarity: "uncommon",
    motif: "pitstop",
    tags: ["Pit stop", "Sécurité"],
  },
  {
    id: "parc-ferme",
    title: "Parc Fermé",
    subject: "La F1",
    description:
      "Le seul parc où personne ne se gare, mais où tout le monde est prié de ne rien toucher.",
    context:
      "Le parc fermé est la zone où les voitures sont contrôlées après les qualifications et la course. Les réglages y sont gelés, sauf conditions particulières prévues par le règlement.",
    rarity: "uncommon",
    motif: "flag",
    tags: ["Réglementation", "Technique"],
  },
  {
    id: "black-orange-flag",
    title: "Black And Orange Flag",
    subject: "La direction de course",
    description:
      "Un drapeau qui signifie « votre voiture perd des morceaux » et que les équipes traduisent par « encore un tour, promis ».",
    context:
      "Le drapeau noir et orange impose à un pilote de rentrer aux stands pour réparer un élément dangereux, souvent une pièce endommagée. Les équipes contestent parfois la décision.",
    rarity: "uncommon",
    motif: "flag",
    tags: ["Drapeaux", "Sécurité"],
  },
  {
    id: "budget-cap",
    title: "Budget Cap",
    subject: "La F1",
    description:
      "Un plafond budgétaire qui a transformé la comptabilité en sport de haut niveau, avec ses propres dépassements de limites.",
    context:
      "Introduit en 2021, le plafond budgétaire limite les dépenses des équipes. Son respect est contrôlé par la FIA et des dépassements ont été sanctionnés depuis sa mise en place.",
    rarity: "uncommon",
    motif: "money",
    tags: ["Budget", "Réglementation"],
  },
  {
    id: "flexi-wing",
    title: "Flexi Wing",
    subject: "La F1",
    description:
      "Une aile qui bouge juste ce qu'il faut pour être légale à l'arrêt et suspecte à 300 km/h.",
    context:
      "Les ailerons flexibles se déforment sous la charge aérodynamique, ce qui peut réduire la traînée. La FIA a régulièrement renforcé les tests de conformité et certaines équipes ont dû modifier leurs pièces.",
    rarity: "uncommon",
    motif: "engine",
    tags: ["Aérodynamique", "Réglementation"],
  },
  {
    id: "braking-magic",
    title: "Brake Magic",
    subject: "Lewis Hamilton",
    description:
      "Un bouton au nom de sortilège, et un épisode où la magie a décidé de fonctionner toute seule.",
    context:
      "Chez Mercedes, le réglage de freins appelé « brake magic » a été au cœur de l'incident de Lewis Hamilton à Bakou en 2021, lorsqu'il a manqué son freinage au restart et est sorti de la piste.",
    rarity: "uncommon",
    motif: "radio",
    tags: ["Lewis Hamilton", "Mercedes"],
  },
  {
    id: "ted-notebook",
    title: "Ted's Notebook",
    subject: "Ted Kravitz",
    description:
      "Un carnet, une caméra, et une capacité à parler plus longtemps que certaines courses ne durent.",
    context:
      "Segment télévisé de Ted Kravitz pour Sky Sports, où il revient sur les coulisses du paddock. Le format, très bavard, est devenu culte chez les fans.",
    rarity: "uncommon",
    motif: "radio",
    tags: ["Médias", "Ted Kravitz"],
  },
  {
    id: "formation-lap",
    title: "Formation Lap",
    subject: "La F1",
    description:
      "Le seul tour où tout le monde est d'accord pour ne pas se dépasser, à part quelques impatients.",
    context:
      "Le tour de formation précède le départ : les pilotes rejoignent la grille en respectant des règles strictes. Certains en profitent pour chauffer les pneus ou vérifier leur voiture.",
    rarity: "uncommon",
    motif: "grid",
    tags: ["Départ"],
  },
  {
    id: "points-finish",
    title: "Points Finisher",
    subject: "La F1",
    description:
      "Dixième, mais dix-huitième au classement des souvenirs de votre grand-mère.",
    context:
      "Le système de points récompense les dix premiers (ou davantage selon les évolutions du barème). Marquer des points est un objectif majeur pour les équipes de milieu de tableau.",
    rarity: "uncommon",
    motif: "trophy",
    tags: ["Points", "Championnat"],
  },
  {
    id: "box-box-box",
    title: "Box Box Box",
    subject: "La F1",
    description:
      "Trois mots répétés trois fois pour être sûrs que le pilote ne confonde pas avec « reste en piste ».",
    context:
      "Message standard des ingénieurs pour appeler un pilote aux stands. La répétition vise à éviter tout malentendu pendant la course.",
    rarity: "common",
    motif: "pitstop",
    tags: ["Radio", "Pit stop"],
  },
  {
    id: "tyres-are-dead",
    title: "Tyres Are Dead",
    subject: "La F1",
    description:
      "Un diagnostic prononcé avec la certitude d'un médecin légiste, et parfois la même précision.",
    context:
      "Formule récurrente à la radio pour signaler une forte dégradation des pneus. Les ingénieurs doivent alors décider d'un arrêt ou d'un prolongement de relais.",
    rarity: "common",
    motif: "tyre",
    tags: ["Pneus", "Radio"],
  },
  {
    id: "plan-b",
    title: "Plan B",
    subject: "La F1",
    description:
      "Quand le plan A ne fonctionne pas, on passe au plan B. Quand le plan B ne fonctionne pas, on annonce le plan C avec beaucoup de calme.",
    context:
      "Les équipes désignent leurs stratégies par des lettres ou des numéros à la radio. Le « plan B » est devenu une expression passe-partout pour tout changement de stratégie en course.",
    rarity: "common",
    motif: "strategy",
    tags: ["Stratégie", "Radio"],
  },
  {
    id: "check-steering-wheel",
    title: "Check The Steering Wheel",
    subject: "La F1",
    description:
      "Le conseil technique universel : si ça ne marche pas, vérifie le volant. Si ça marche toujours pas, vérifie encore le volant.",
    context:
      "Les volants de F1 comptabilisent des dizaines de commandes. Les ingénieurs demandent régulièrement aux pilotes de vérifier un réglage ou un bouton en course.",
    rarity: "common",
    motif: "radio",
    tags: ["Radio", "Technique"],
  },
  {
    id: "multi-function-wheel",
    title: "Multi-Function Steering Wheel",
    subject: "La F1",
    description:
      "Un volant avec plus de boutons qu'une console de jeu, et un pilote qui doit quand même freiner au bon moment.",
    context:
      "Le volant d'une monoplace moderne regroupe de nombreuses fonctions : différentiel, freinage, récupération d'énergie, radio. Les pilotes doivent les gérer à grande vitesse.",
    rarity: "common",
    motif: "engine",
    tags: ["Technique", "Volant"],
  },
  {
    id: "team-orders",
    title: "Team Orders",
    subject: "La F1",
    description:
      "Une décision sportive expliquée avec des mots si diplomatiques qu'on croirait une réunion de copropriétaires.",
    context:
      "Les consignes d'équipe demandent à un pilote de favoriser son coéquipier pour le bien de l'écurie. Elles sont autorisées mais souvent critiquées quand elles changent l'issue d'une course.",
    rarity: "common",
    motif: "radio",
    tags: ["Équipe", "Radio"],
  },
  {
    id: "fastest-lap",
    title: "Fastest Lap",
    subject: "La F1",
    description:
      "Le tour le plus rapide, souvent signé par quelqu'un qui n'a plus rien à perdre et des pneus tout neufs.",
    context:
      "Le meilleur tour en course peut rapporter un point supplémentaire selon le règlement en vigueur. Il donne parfois lieu à des arrêts tardifs pour aller le chercher.",
    rarity: "common",
    motif: "trophy",
    tags: ["Statistiques", "Course"],
  },
  {
    id: "red-flag",
    title: "Red Flag",
    subject: "La F1",
    description:
      "La course s'arrête, les mécaniciens deviennent des sprinteurs, et les pronostics deviennent des conjectures.",
    context:
      "Le drapeau rouge interrompt une séance ou une course, généralement pour des raisons de sécurité. La reprise se fait souvent derrière la voiture de sécurité, avec une grille réorganisée.",
    rarity: "common",
    motif: "flag",
    tags: ["Drapeaux", "Sécurité"],
  },
  {
    id: "virtual-safety-car",
    title: "Virtual Safety Car",
    subject: "La F1",
    description:
      "Une voiture de sécurité imaginaire qui oblige tout le monde à rouler lentement, sans que personne ne puisse lui en vouloir.",
    context:
      "La voiture de sécurité virtuelle (VSC) impose un rythme réduit sur l'ensemble du circuit sans déployer de voiture physique. Elle est souvent utilisée pour des incidents mineurs.",
    rarity: "common",
    motif: "safetycar",
    tags: ["Safety Car", "Course"],
  },
  {
    id: "tyre-blankets",
    title: "Tyre Blankets",
    subject: "Pirelli",
    description:
      "Des couvertures chauffantes pour pneus, et une équipe entière qui vérifie la température comme un parent inquiet.",
    context:
      "Les couvertures chauffantes maintiennent les pneus à température avant leur utilisation. Leur suppression a été discutée dans le cadre des évolutions techniques et environnementales.",
    rarity: "common",
    motif: "tyre",
    tags: ["Pneus", "Technique"],
  },
  {
    id: "wind-tunnel",
    title: "Wind Tunnel Hours",
    subject: "La F1",
    description:
      "Un nombre d'heures limité par le règlement, et des ingénieurs qui comptent les minutes comme des vacances.",
    context:
      "Le temps passé en soufflerie est encadré par le règlement, selon le classement des équipes, afin de limiter les écarts de performance. Les équipes les mieux classées disposent de moins d'heures.",
    rarity: "common",
    motif: "engine",
    tags: ["Technique", "Aérodynamique"],
  },
  {
    id: "paddock-club",
    title: "Paddock Club",
    subject: "La F1",
    description:
      "L'endroit où l'on regarde la course avec une coupe à la main et une vue imprenable sur le budget marketing.",
    context:
      "Le Paddock Club est l'hospitalité premium des Grands Prix, réservée aux invités et aux partenaires. Il symbolise l'aspect business et mondain de la F1.",
    rarity: "common",
    motif: "money",
    tags: ["Paddock", "Hospitalité"],
  },
  {
    id: "grid-walk",
    title: "Grid Walk",
    subject: "Martin Brundle",
    description:
      "Une promenade sur la grille où un journaliste tente d'interviewer des célébrités qui regardent ailleurs.",
    context:
      "Exercice télévisé consistant à parcourir la grille avant le départ pour récolter des réactions. Martin Brundle en est l'une des figures les plus connues.",
    rarity: "common",
    motif: "grid",
    tags: ["Médias", "Martin Brundle"],
  },
  {
    id: "press-conference",
    title: "Press Conference Face",
    subject: "La F1",
    description:
      "Le regard d'un pilote qui répond pour la troisième fois à la même question avec la même phrase préenregistrée.",
    context:
      "Les conférences de presse FIA réunissent les pilotes avant chaque Grand Prix. Les réponses prudentes et les formules répétées y sont monnaie courante.",
    rarity: "common",
    motif: "radio",
    tags: ["Médias", "Pilotes"],
  },
  {
    id: "marshals",
    title: "The Marshals",
    subject: "Les commissaires",
    description:
      "Des bénévoles qui agitent des drapeaux sous la pluie pendant que le monde entier regarde les voitures.",
    context:
      "Les commissaires de piste assurent la sécurité et signalent les incidents à l'aide de drapeaux. Leur travail bénévole est essentiel au déroulement des week-ends de course.",
    rarity: "common",
    motif: "flag",
    tags: ["Commissaires", "Sécurité"],
  },
  {
    id: "gravel-trap",
    title: "Gravel Trap",
    subject: "La F1",
    description:
      "Un bac à graviers qui accueille les sorties de piste avec la discrétion d'un piège à sable pour voitures.",
    context:
      "Les bacs à graviers ralentissent les voitures qui sortent de piste. Ils ont été remplacés sur certains circuits par des zones asphaltées, pour des raisons de sécurité et de maintien en piste.",
    rarity: "common",
    motif: "crash",
    tags: ["Circuit", "Sécurité"],
  },
  {
    id: "motorhome",
    title: "Motorhome Wars",
    subject: "La F1",
    description:
      "Des villages de luxe mobiles où l'on négocie des contrats entre deux cafés et une salle de sport.",
    context:
      "Les motorhomes des équipes servent d'espaces d'hospitalité et de travail dans l'enceinte du paddock. Leur taille et leur confort sont devenus un marqueur du statut des écuries.",
    rarity: "common",
    motif: "money",
    tags: ["Paddock", "Équipes"],
  },
  {
    id: "norris-self-deprecation",
    title: "I'm An Idiot",
    subject: "Lando Norris",
    quote: "I'm an idiot.",
    description:
      "La spécialité d'un pilote capable de se saborder verbalement en trois mots, puis de sourire comme si tout allait bien.",
    context:
      "Lando Norris a souvent recours à l'autodérision à la radio après une erreur. Son ton dédramatisé plaît beaucoup à la communauté.",
    rarity: "common",
    motif: "radio",
    tags: ["Lando Norris", "McLaren"],
  },
  {
    id: "albon-defence",
    title: "The Defence",
    subject: "Alexander Albon",
    description:
      "Défendre sa position avec une voiture plus lente : l'art de transformer un rétroviseur en mur infranchissable.",
    context:
      "Alexander Albon s'est illustré par plusieurs défenses déterminées en fond de peloton, saluées par les fans pour leur intelligence et leur fair-play.",
    rarity: "common",
    motif: "helmet",
    tags: ["Alexander Albon", "Williams"],
  },
  {
    id: "sprint-qualifying",
    title: "Sprint Weekend Confusion",
    subject: "La F1",
    description:
      "Un week-end avec deux qualifications, deux courses et un nombre de séances libres qui ne fait rire personne dans les tribunes.",
    context:
      "Le format sprint, introduit en 2021, ajoute une course courte le samedi et modifie l'ordre des séances. Son calendrier et ses règles ont évolué plusieurs fois depuis.",
    rarity: "common",
    motif: "calendar",
    tags: ["Format", "Sprint"],
  },
];
