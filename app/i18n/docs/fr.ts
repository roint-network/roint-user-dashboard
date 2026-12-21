// Docs in French. Text only, laid over the English pages (see ./types.ts and TRANSLATING.md):
// code, links and anchors stay as in English; tests/docs-i18n.test.ts checks that they line up.

import type { DocsTranslation } from "./types";

const t: DocsTranslation = {
  docs: {
    "quickstart": {
      title: "Bien démarrer avec ROInt",
      description: "Tout au même endroit : ce qu’est ROInt, ce qui fonctionne dans cette bêta publique, et comment passer d’un ESP32 et d’un MQ-135 à des mesures en direct dans votre navigateur.",
      sections: {
        "what-is-roint": {
          title: "Ce qu’est ROInt",
          paragraphs: [
            "ROInt (Real-time Olfactory Intelligence Network) est un projet open source qui construit un réseau mondial de nez électroniques à bas coût. Trois couches fonctionnent ensemble : les ROInt Nodes (un ESP32 avec des capteurs de gaz) collectent les mesures, la blockchain Peaq donne à chaque nœud une identité vérifiable et enregistre les récompenses, et une recherche ouverte en IA transforme les données vérifiées en modèles qui reconnaissent les odeurs.",
            "La question de recherche derrière le projet : un réseau de capteurs bon marché et différents peut-il reconnaître des odeurs de façon fiable, d’un appareil à l’autre, d’un lieu à l’autre et dans le temps ?",
          ],
        },
        "what-is-a-node": {
          title: "Ce qu’est un ROInt Node",
          paragraphs: [
            "Un ROInt Node est un appareil de mesure physique : un ESP32 avec ses capteurs (aujourd’hui MQ-135 et MQ-3, plus tard le bruit et d’autres modules), placé quelque part pour mesurer l’environnement ou enregistrer des échantillons. Au premier démarrage, sa puce crée une clé privée qui ne la quitte jamais ; l’ID du nœud est dérivé de cette clé, donc une même carte reste toujours le même nœud. Chaque mesure envoyée est signée avec cette clé et appartient au portefeuille qui a revendiqué le nœud.",
            "Dans la blockchain, « nœud » désigne en général un ordinateur qui fait tourner la chaîne. Ce n’est pas le cas d’un ROInt Node. C’est un nœud de données au sens DePIN : il fournit des mesures du monde réel, et la blockchain Peaq (gérée par les validateurs de Peaq) conserve les preuves de ces données et l’identité on-chain du nœud.",
          ],
          bullets: [
            "Ce qu’il fait : mesurer l’air (et plus tard le bruit), signer chaque mesure avec la clé de sa puce, l’envoyer au réseau ROInt, apparaître dans l’explorateur et gagner des récompenses de test (tROINT) pour son propriétaire.",
            "Ce qu’il ne fait pas : stocker ou valider la blockchain, produire des blocs, voter pour le consensus, détenir des fonds, ni avoir besoin de jetons ou de gas.",
            "Le serveur du réseau ROInt vérifie chaque signature et la qualité des données, les stocke et les scelle dans des preuves sur Peaq.",
            "Votre portefeuille possède vos nœuds : il les revendique, signe les modifications (nom, usage, transfert) et reçoit les récompenses.",
          ],
          callout: "En bref : un ROInt Node est votre boîtier de capteurs doté de sa propre identité cryptographique. Ce n’est ni un validateur, ni un mineur, ni un nœud complet.",
          links: ["Glossaire"],
        },
        "beta-status": {
          title: "Ce qui fonctionne dans la bêta publique",
          bullets: [
            "Rejoignez le réseau avec un vrai ESP32 + MQ-135 / MQ-3 depuis l’app contributeur : câblage généré, flashage depuis le navigateur, vérification matérielle, revendication par portefeuille, et un nom et un avatar pour votre nœud.",
            "Un portefeuille, plusieurs nœuds, chacun avec ses capteurs. Les nœuds peuvent être renommés, gérés (Wi-Fi, firmware, emplacement) par USB et transférés vers un autre portefeuille avec deux signatures.",
            "Envois signés toutes les 10 secondes, diffusés en direct vers l’explorateur, les pages des nœuds et l’app.",
            "Firmware 0.4.2 (actuel) : une mémoire tampon hors ligne qui conserve environ 12 heures de mesures signées sans Wi-Fi, un point d’accès de configuration (maintenez BOOT) pour changer de Wi-Fi depuis un téléphone, des sessions d’échantillonnage guidées et des envois qui vérifient le certificat du serveur.",
            "Récompenses de test : 0,01 tROINT par envoi valide (jusqu’à 50 par nœud et par jour), niveaux, séries, succès et un classement public. Voir Récompenses et transactions pour le détail des calculs.",
            "IA : détection automatique des événements d’odeur et un modèle ouvert entraîné sur les étiquettes des propriétaires.",
            "Preuves : les envois sont scellés dans des racines de Merkle envoyées sur Peaq ; chaque journée terminée est publiée en CSV ouvert dont le hash (et l’adresse IPFS, une fois épinglé) est inscrit on-chain.",
            "Identité : le contrat on-chain NodeRegistry vérifie la signature P-256 propre à chaque puce. La vérification facultative par caméra donne au nœud le badge bleu.",
            "Deux façons de participer : la surveillance de l’environnement (configurée une fois) ou la collecte d’échantillons (enregistrements guidés et signés d’échantillons nommés, contrôlés pour leur intégrité et leur cohérence physique), ou les deux.",
            "On-chain sur Peaq Agung : preuves de données, le NodeRegistry et des racines quotidiennes de récompenses tROINT que vous réclamez depuis l’app (Rewards).",
          ],
        },
        "what-you-need": {
          title: "Ce qu’il vous faut",
          bullets: [
            "Une carte de développement ESP32 classique ou ESP32-S3 et un câble USB de données (les câbles de charge seule ne fonctionnent pas).",
            "Un module capteur de gaz analogique MQ-135 (ou MQ-3).",
            "Une alimentation 5 V régulée pour l’élément chauffant du capteur, et deux résistances par capteur : 12 kΩ et 20 kΩ.",
            "Chrome ou Edge sur un ordinateur de bureau (Web Serial est requis).",
            "Facultatif : un portefeuille EVM comme MetaMask, pour rejoindre le testnet.",
          ],
        },
        path: {
          title: "Le parcours en 5 étapes",
          steps: [
            {
              title: "Choisissez votre matériel",
              detail: "Ouvrez l’app (Launch app → Add node), choisissez Classic ESP32 ou ESP32-S3, puis MQ-135 et/ou MQ-3.",
            },
            {
              title: "Câblez",
              detail: "Suivez le schéma de câblage généré pour vos composants exacts : alimentation 5 V vers VCC, masse commune et un pont diviseur 12 kΩ / 20 kΩ entre AOUT et le GPIO indiqué.",
            },
            {
              title: "Connectez et testez",
              detail: "Branchez l’USB et cliquez sur Connect. Si la carte tourne sous un autre firmware, installez le firmware de nœud ROInt depuis le navigateur, puis suivez les mesures en direct jusqu’à ce que chaque capteur affiche un bon signal.",
            },
            {
              title: "Nommez et revendiquez",
              detail: "Donnez au nœud un nom et un avatar (facultatif). Votre carte signe un défi à usage unique avec sa propre clé privée (vérification matérielle) et votre portefeuille signe pour le revendiquer. Vous obtenez un ID de nœud et une carte QR.",
            },
            {
              title: "En ligne",
              detail: "Saisissez votre Wi-Fi 2,4 GHz. Quand le réseau reçoit le premier envoi signé, une confirmation ouvre la page de votre nœud. Il envoie ses mesures toutes les 10 secondes et apparaît dans l’explorateur avec son pays et sa ville.",
            },
          ],
          links: ["Rejoindre le réseau", "Explorer les données en direct"],
        },
        wiring: {
          title: "Câbler le MQ-135",
          image: {
            alt: "Un module MQ-135 câblé à un ESP32 DevKit classique : VCC vers une alimentation 5 V séparée, AO via un diviseur 12 kΩ / 20 kΩ vers GPIO 34, et toutes les masses reliées",
            caption: "Un MQ-135 sur GPIO 34 d’un ESP32 DevKit classique. Un second capteur reprend le même circuit sur GPIO 35. Vérifiez les noms des broches de votre module avant de le mettre sous tension.",
          },
          bullets: [
            "VCC du capteur → 5 V régulé externe. Alimentez l’ESP32 par USB. N’injectez pas de courant par la broche 5 V/VIN de la carte.",
            "GND du capteur, négatif de l’alimentation et GND de l’ESP32 → reliés ensemble. Sans masse commune, les mesures n’ont aucun sens.",
            "AOUT du capteur → 12 kΩ → GPIO 34, et GPIO 34 → 20 kΩ → GND. Sous 5 V, cela donne environ 3,1 V sur la broche, dans la limite de l’ESP32.",
            "Laissez DOUT non connecté. Pour un second capteur, répétez sur GPIO 35 avec son propre diviseur.",
          ],
          callout: "Si votre module limite déjà AOUT à 3,3 V, mesurez-le d’abord et n’ajoutez pas de second diviseur. Une mesure bloquée à 4095 signifie que la broche est à sa limite ou au-delà : débranchez et vérifiez le diviseur.",
        },
        "reading-output": {
          title: "Lire la sortie",
          paragraphs: [
            "Par USB, le firmware du nœud affiche une ligne JSON par mesure toutes les 2 secondes (le parcours d’inscription les montre en direct ; tout moniteur série à 115200 bauds convient aussi). En Wi-Fi, il envoie les mêmes valeurs toutes les 10 secondes, signées avec la clé du nœud.",
            "adc_raw est la valeur de l’ADC 12 bits (0–4095) et adc_pin_mv la tension sur la broche de l’ESP32. Plus la valeur est haute, plus il y a de gaz auxquels le MQ-135 réagit (vapeurs d’alcool, ammoniac, fumée, etc.). Ce sont des valeurs brutes, non étalonnées : ni des ppm, ni un indice de qualité de l’air, ni une alarme de sécurité.",
          ],
        },
        troubleshooting: {
          title: "Si quelque chose ne marche pas",
          bullets: [
            "La carte n’apparaît pas dans la liste des ports : utilisez un câble de données et installez le pilote USB-série de la puce de votre carte (CP210x ou CH340).",
            "Le flashage échoue ou se bloque : maintenez le bouton BOOT de la carte pendant la connexion, puis relâchez-le.",
            "Port occupé : fermez Arduino IDE, PlatformIO ou tout autre moniteur série qui utilise la carte.",
            "Mesures proches de 0 : mauvais GPIO ou AOUT non connecté. Mesures bloquées à 4095 : diviseur absent, débranchez immédiatement.",
            "Les mesures dérivent pendant les premières minutes : c’est la chauffe normale. Les capteurs MQ ont besoin d’un long rodage pour des valeurs stables.",
          ],
          links: ["Plus de dépannage"],
        },
        "network-details": {
          title: "Informations sur le réseau",
          callout: "Le site ne demande jamais à votre portefeuille autre chose que votre adresse publique. Ne partagez jamais une phrase de récupération ni une clé privée.",
        },
        "go-further": {
          title: "Aller plus loin",
          bullets: [
            "Matériel et firmware : choix des cartes, la conception d’un nœud avec BME688 et le fonctionnement du firmware.",
            "Données et validation : le schéma de données prévu, les contrôles de qualité et la provenance.",
            "Recherche : questions ouvertes, protocoles d’échantillonnage et évaluation équitable des modèles.",
            "Contribuer : code, matériel, recherche, documentation et traduction sont tous bienvenus.",
          ],
          links: [
            "Vos nœuds, noms et propriété",
            "Récompenses et transactions",
            "Provenance des données et preuves on-chain",
            "Installation du matériel",
            "Questions de recherche",
            "Comment contribuer",
          ],
        },
      },
    },
    "hardware": {
      title: "Installation du matériel",
      description: "Préparez un nœud capteur et passez en revue les limites électriques et scientifiques avant l’assemblage.",
      sections: {
        "supported-configurations": {
          title: "Prototype actuel",
          image: {
            alt: "Un module MQ-135 câblé à un ESP32 DevKit classique : VCC vers une alimentation 5 V séparée, AO via un diviseur 12 kΩ / 20 kΩ vers GPIO 34, et toutes les masses reliées",
            caption: "Un capteur sur un ESP32 classique. Le parcours d’inscription dessine ce schéma pour votre carte, vos capteurs et vos broches exacts. Vérifiez les noms des broches de votre module avant de le mettre sous tension.",
          },
          paragraphs: [
            "Le firmware de nœud ROInt (0.4.2) fonctionne sur un ESP32 classique ou un ESP32-S3 avec un ou deux capteurs analogiques MQ-135 / MQ-3. Il fournit les valeurs ADC brutes et la tension en millivolts sur la broche de l’ADC, signe chaque mesure avec la clé propre à la puce et l’envoie en Wi-Fi. Il ne donne pas de concentrations de gaz étalonnées et n’est pas un instrument de sécurité certifié.",
          ],
        },
        "candidate-parts": {
          title: "Liste de contrôle du câblage",
          bullets: [
            "Sur un ESP32 classique, le schéma utilise GPIO 34 (ADC1) pour un capteur et GPIO 35 pour un second capteur facultatif. Le navigateur permet de choisir d’autres broches ADC1 compatibles.",
            "Utilisez une alimentation 5 V régulée séparée, dimensionnée pour le ou les modules exacts ; alimentez l’ESP32 à part. Reliez la masse du capteur, le négatif de l’alimentation et la masse de l’ESP32.",
            "Pour une sortie analogique en 5 V, utilisez par voie un diviseur 12 kΩ en série / 20 kΩ vers GND avant l’ADC. Vérifiez que le point de l’ADC reste ≤ 3,3 V. Contrôlez d’abord le module : ne divisez pas deux fois une sortie déjà limitée.",
            "Laissez DOUT inutilisé. Notez la révision du module capteur et de la carte, et respectez le temps de chauffe indiqué par le fabricant. Les valeurs ADC brutes ne sont ni des ppm, ni un indice AQI, ni une évaluation du danger.",
            "L’installation du firmware efface le programme et les données de l’ESP32. N’utilisez qu’une carte que vous acceptez de reprogrammer.",
          ],
          links: ["Ouvrir le parcours d’inscription"],
        },
        "module-differences": {
          title: "Pourquoi le module exact compte",
          paragraphs: [
            "Un capteur et un module de breakout ne sont pas interchangeables : les modules peuvent différer par leurs régulateurs, leur adaptation de niveaux, les noms de broches et la plage de sortie analogique. Les modules de la famille MQ demandent aussi d’alimenter un élément chauffant et peuvent présenter des tensions dangereuses pour les entrées de l’ESP32. Consultez les fiches techniques de la carte et du module précis avant de concevoir un raccordement.",
          ],
        },
        "electrical-safety": {
          title: "Sécurité électrique",
          paragraphs: [
            "Avant l’assemblage, vérifiez la tension logique, les besoins du module capteur, l’affectation des broches, le courant de chauffe et les niveaux de sortie dans la documentation du fabricant. Ne branchez pas la sortie d’un module inconnu directement sur une entrée de l’ESP32. Notez les révisions exactes de la carte et du module utilisés lors de tout essai.",
          ],
          callout: "Le BME688 figure dans la feuille de route matérielle ; le firmware actuel du nœud prend en charge le MQ-135 et le MQ-3. Vérifiez la tension et les noms de broches de tout module avant de l’alimenter.",
        },
      },
    },
    "firmware": {
      title: "Firmware et logiciel du nœud",
      description: "Le firmware roint-node : clé de l’appareil, protocole USB et envois signés.",
      sections: {
        overview: {
          title: "Un seul firmware pour tous les nœuds",
          paragraphs: [
            "Le parcours d’inscription flashe roint-node sur des cartes ESP32 classiques ou ESP32-S3 directement depuis le navigateur. Le même firmware gère un ou deux capteurs MQ-135 / MQ-3 sur n’importe quelle broche analogique compatible.",
          ],
          bullets: [
            "Identité de l’appareil : une clé P-256 générée au premier démarrage avec le générateur aléatoire matériel et stockée en flash. L’ID du nœud correspond aux 8 premiers octets de SHA-256(clé publique).",
            "Vérification matérielle : signe par USB des défis à usage unique envoyés par le serveur.",
            "Test en direct : affiche les mesures brutes par USB toutes les 2 secondes.",
            "Envois signés : envoie (POST) les mesures toutes les 10 secondes avec un en-tête X-ROInt-Signature (ECDSA au format DER sur le SHA-256 du corps exact).",
            "Heure réelle (0.3) : règle son horloge par NTP et ajoute measured_at à chaque envoi, pour que les mesures gardent l’instant où elles ont été prises.",
            "Mémoire tampon hors ligne (0.3) : si les envois n’aboutissent pas, il continue de signer une mesure toutes les 30 secondes et la stocke en flash (environ 12 heures), puis envoie l’arriéré en commençant par la plus ancienne. Le réseau accepte les mesures en tampon jusqu’à 24 heures de retard.",
            "Point d’accès de configuration (0.3) : maintenez BOOT 3 secondes (ou démarrez sans Wi-Fi configuré) et il ouvre un réseau Wi-Fi nommé ROInt-xxxxxx avec une page pour choisir un nouveau réseau depuis votre téléphone. Seul le Wi-Fi peut y être modifié ; il se ferme après 10 minutes.",
            "Sessions d’échantillonnage (0.4) : le nœud reçoit un enregistrement guidé dans la réponse à son envoi habituel, enregistre à 1 Hz et signe l’enregistrement complet.",
            "Correctif de stabilité (0.4.1) : les versions précédentes pouvaient planter juste après un envoi (cause de redémarrage panic ou watchdog) et redémarrer toutes les ~10 secondes. Mettez à jour par USB ; l’ID du nœud est conservé.",
            "Sécurité (0.4.2, actuelle) : les envois vers roint.network vérifient le certificat du serveur, si bien qu’un Wi-Fi malveillant ne peut pas se faire passer pour le réseau, et le point d’accès de configuration ne s’ouvre plus tout seul en cas de perte du Wi-Fi. Mettez à jour par USB ; l’ID du nœud est conservé.",
          ],
        },
        "keep-your-id": {
          title: "Les mises à jour conservent l’ID du nœud",
          paragraphs: [
            "La clé du nœud se trouve dans la mémoire flash (NVS à 0x9000), que les mises à jour du firmware ne touchent pas : une mise à jour conserve le même nœud, son nom, ses récompenses et son historique. Seule une installation sur une carte qui tourne sous un autre firmware l’efface et crée un nouveau nœud.",
            "Chaque effacement est demandé avant. Une carte avec un autre firmware indique ce qui sera effacé. Une carte qui est déjà un ROInt Node propose Keep this node (mise à jour, identité conservée) ou Erase and start as a new node, qui détruit sa clé et vous demande de taper ERASE.",
            "Le premier démarrage après une installation complète prépare le stockage de la mémoire tampon hors ligne et peut prendre jusqu’à 30 secondes avant que la carte réponde.",
            "Pour mettre à jour ou changer de Wi-Fi sans vous réinscrire : App → Add node → « A node I already have », puis branchez en USB. De là, vous pouvez aussi mettre à jour l’emplacement du nœud après un déménagement.",
          ],
        },
        "usb-protocol": {
          title: "Protocole USB",
          paragraphs: [
            "Des objets JSON, un par ligne, à 115200 bauds. Commandes envoyées par le navigateur :",
          ],
        },
        build: {
          title: "Le compiler vous-même",
          callout: "Une première installation efface la carte ; les mises à jour conservent l’ID du nœud. Les informations Wi-Fi restent sur la carte et ne sont jamais envoyées à ROInt. La version pour ESP32 classique utilise la table de partitions huge_app (3 Mo d’application, 896 Ko pour la mémoire tampon hors ligne).",
        },
      },
    },
  },
  dev: {
    "quickstart": {
      title: "Démarrage rapide",
      description: "Faites votre première requête à la ROInt Open API en moins d’une minute. Sans clé, sans inscription.",
      body: `La ROInt Open API sert tout ce que produit le réseau : les ROInt Nodes et leurs mesures brutes, les envois signés avec leurs preuves de Merkle sur Peaq, les jeux de données ouverts quotidiens, les récompenses et les modules d’IA. Elle est gratuite, ouverte et compatible CORS : vous pouvez l’appeler depuis un serveur, un notebook ou un navigateur.

L’URL de base est \`https://roint.network/v1\`.

## 1. Appeler l’API {#1-call-the-api}

Aucune clé n’est nécessaire. Demandez un résumé du réseau :

\`\`\`bash curl
curl https://roint.network/v1/network
\`\`\`

\`\`\`js JavaScript
const response = await fetch("https://roint.network/v1/network");
const { data } = await response.json();
console.log(data);
\`\`\`

\`\`\`python Python
import requests

data = requests.get("https://roint.network/v1/network").json()["data"]
print(data)
\`\`\`

Chaque réponse est du JSON avec le résultat dans \`data\`. Les listes ont aussi un objet \`page\` ; les erreurs ont à la place un objet \`error\`. Voir [Réponses et erreurs](/developers/responses).

## 2. Lister les nœuds et lire leurs données {#2-list-nodes-and-read-their-data}

Listez les nœuds en ligne en ce moment, puis demandez à l’un d’eux ses mesures des dernières 24 heures :

\`\`\`bash curl
curl "https://roint.network/v1/nodes?online=true&limit=5"
curl "https://roint.network/v1/nodes/302babc01a8f7d64/readings?sensor=MQ-135"
\`\`\`

\`\`\`js JavaScript
const BASE = "https://roint.network/v1";
const { data: nodes } = await (await fetch(\`\${BASE}/nodes?online=true&limit=5\`)).json();
const { data: readings } = await (await fetch(\`\${BASE}/nodes/\${nodes[0].id}/readings?sensor=MQ-135\`)).json();
console.log(nodes[0].name, readings.at(-1));
\`\`\`

\`\`\`python Python
from roint import Client   # pip install roint

roint = Client()
node = next(roint.nodes(online=True))
for reading in roint.readings(node["id"], sensor="MQ-135"):
    print(reading["ts"], reading["raw"])
\`\`\`

Les mesures sont des valeurs **brutes et non étalonnées** de capteurs de gaz MQ : utilisez-les pour comparer des variations dans le temps et entre lieux, pas comme des concentrations.

## 3. Obtenir une clé gratuite {#3-get-a-free-key}

Sans clé, vous avez droit à 30 requêtes par minute. Pour 300 par minute, connectez-vous avec votre portefeuille sur [Clés d’API](/app/api) (une signature, sans e-mail) et envoyez la clé dans l’en-tête \`X-API-Key\` :

\`\`\`bash
curl -H "X-API-Key: roint_..." https://roint.network/v1/nodes
\`\`\`

Voir [Clés d’API](/developers/authentication) et [Limites de débit](/developers/rate-limits).

## 4. Vérifier plutôt que croire {#4-verify-don-t-trust}

Ce qui distingue ROInt : vous n’avez pas à faire confiance à notre serveur. Chaque envoi est accompagné d’une preuve de Merkle vers une racine inscrite sur la blockchain Peaq, et chaque jeu de données quotidien a son hash on-chain. [Vérifier une mesure soi-même](/developers/guides/verify-reading) montre toute la vérification en une vingtaine de lignes.

## Étapes suivantes {#next-steps}

- [Concepts clés](/developers/nodes-and-readings) : comment s’articulent nœuds, envois, preuves et jeux de données.
- [Référence de l’API](/developers/reference) : tous les endpoints, avec des requêtes en direct depuis votre navigateur.
- [SDK Python](/developers/sdk-python) et [SDK TypeScript](/developers/sdk-typescript).`,
    },
    "authentication": {
      title: "Clés d'API",
      description: "L'API fonctionne sans clé. Une clé gratuite, créée en vous connectant avec votre portefeuille, relève vos limites.",
      body: `Tous les endpoints sont publics. Une clé sert seulement à vous identifier : vous obtenez des limites plus hautes que les appels anonymes qui partagent une IP.

| Niveau | Comment l'obtenir | Par minute | Par jour UTC |
|---|---|---|---|
| Anonyme | Rien à faire | 30 | 1 000 par IP |
| Gratuit | Connectez-vous avec votre portefeuille sur [Clés d'API](/app/api) | 300 | 50 000 |
| Recherche | Demandez sur GitHub avec une courte description du projet | 1 200 | 500 000 |

## Créer une clé {#create-a-key}

1. Ouvrez [roint.network/app/api](/app/api).
2. Connectez-vous avec votre portefeuille (Sign-In with Ethereum : une signature, aucune transaction, aucun e-mail).
3. Créez une clé et copiez-la. Les clés commencent par \`roint_\` et ne s'affichent qu'une fois.

Vous pouvez avoir plusieurs clés, les nommer et révoquer n'importe laquelle sur la même page.

## Envoyer la clé {#send-the-key}

Utilisez l'un ou l'autre de ces en-têtes :

\`\`\`bash curl
curl -H "X-API-Key: roint_..." https://roint.network/v1/network
# or
curl -H "Authorization: Bearer roint_..." https://roint.network/v1/network
\`\`\`

\`\`\`js JavaScript
const response = await fetch("https://roint.network/v1/network", {
  headers: { "X-API-Key": process.env.ROINT_API_KEY },
});
\`\`\`

\`\`\`python Python
from roint import Client

roint = Client(api_key=os.environ["ROINT_API_KEY"])
\`\`\`

Chaque réponse indique le niveau appliqué dans \`X-ROInt-Tier\`.

> **Remarque:** Une clé inconnue ou révoquée reçoit \`401 unauthorized\` ; la requête n'est pas rétrogradée en anonyme sans le dire. Retirez l'en-tête si vous vouliez appeler sans clé.

## Garder les clés privées {#keep-keys-private}

Les clés sont liées au quota de votre portefeuille. Gardez-les sur un serveur ou dans des variables d'environnement, pas dans du code front-end ni dans des dépôts publics. Si l'une fuit, révoquez-la sur [Clés d'API](/app/api) et créez-en une autre.`,
    },
    "rate-limits": {
      title: "Limites de débit",
      description: "Limites par minute et par jour selon le niveau, les en-têtes qui les indiquent et comment patienter avant de réessayer.",
      body: `Les limites sont comptées par clé, ou par IP pour les appels anonymes, sur une fenêtre d'une minute et par jour UTC.

| Niveau | Par minute | Par jour UTC |
|---|---|---|
| Anonyme | 30 | 1 000 |
| Clé gratuite | 300 | 50 000 |
| Clé recherche | 1 200 | 500 000 |

## En-têtes {#headers}

Chaque réponse, erreurs comprises, indique où vous en êtes :

| En-tête | Signification |
|---|---|
| \`X-RateLimit-Limit\` | Requêtes autorisées pendant la minute en cours |
| \`X-RateLimit-Remaining\` | Requêtes restantes pendant la minute en cours |
| \`X-RateLimit-Reset\` | Secondes avant la remise à zéro de la minute |
| \`X-ROInt-Tier\` | \`anonymous\`, \`free\` ou \`research\` |

## Quand vous atteignez la limite {#when-you-hit-the-limit}

Vous recevez \`429 rate_limited\` avec un en-tête \`Retry-After\` en secondes. Attendez ce délai, puis réessayez :

\`\`\`js JavaScript
async function get(url, key) {
  for (;;) {
    const response = await fetch(url, { headers: key ? { "X-API-Key": key } : {} });
    if (response.status !== 429) return response.json();
    await new Promise((resolve) => setTimeout(resolve, Number(response.headers.get("Retry-After")) * 1000));
  }
}
\`\`\`

\`\`\`python Python
import time, requests

def get(url, key=None):
    while True:
        response = requests.get(url, headers={"X-API-Key": key} if key else {})
        if response.status_code != 429:
            return response.json()
        time.sleep(int(response.headers["Retry-After"]))
\`\`\`

Le SDK Python le fait pour vous.

> **Astuce:** Pour tout l'historique, téléchargez un [jeu de données quotidien](/developers/datasets) (un fichier par jour) au lieu de parcourir les lectures page par page. Cela coûte une seule requête.`,
    },
    "responses": {
      title: "Réponses et erreurs",
      description: "L'enveloppe de réponse, la pagination, les codes d'erreur et les conventions suivies par tous les endpoints.",
      body: `## L'enveloppe {#the-envelope}

Chaque réponse est du JSON sous l'une de ces trois formes :

\`\`\`json One object
{ "data": { "id": "302babc01a8f7d64", "name": "mq3-raksi-hound" } }
\`\`\`

\`\`\`json A list
{ "data": [ { "id": "302babc01a8f7d64" } ], "page": { "number": 1, "size": 25, "total": 2, "pages": 1 } }
\`\`\`

\`\`\`json An error
{ "error": { "code": "not_found", "message": "No node with that ID." } }
\`\`\`

## Pagination {#pagination}

Les listes acceptent \`page\` (à partir de 1) et \`limit\` (25 par défaut, jusqu'à 100 ; lectures jusqu'à 1 000). L'objet \`page\` indique où vous en êtes :

| Champ | Signification |
|---|---|
| \`number\` | Cette page |
| \`size\` | Éléments par page |
| \`total\` | Éléments dans toute la liste |
| \`pages\` | Nombre de pages |

Continuez à demander \`page + 1\` jusqu'à ce que \`number\` soit égal à \`pages\`. Les SDK parcourent les pages pour vous.

## Erreurs {#errors}

| Statut | \`code\` | Quand |
|---|---|---|
| 400 | \`bad_request\` | Un paramètre manque ou n'est pas valide ; \`message\` dit lequel |
| 401 | \`unauthorized\` | La clé d'API est inconnue ou révoquée |
| 404 | \`not_found\` | Aucun nœud, envoi, jour ou module de ce type |
| 429 | \`rate_limited\` | Limite dépassée ; voir \`Retry-After\` |
| 503 | \`unavailable\` | Une dépendance (base de données ou chaîne) est brièvement injoignable ; réessayez |

## Conventions {#conventions}

- **Les dates et heures** sont en ISO-8601, en UTC (\`2026-10-31T17:37:00.000Z\`). Les jours sont des jours UTC (\`2026-10-31\`).
- **Les ID de nœud** font 16 caractères hexadécimaux, dérivés de la clé publique du nœud.
- **Les hachages** sont des SHA-256 en hexadécimal minuscule sans \`0x\` ; les hachages de transaction et les adresses utilisent \`0x\`.
- **Les montants de jetons** sont des chaînes décimales dans l'unité de base à 18 décimales, avec une chaîne \`tROINT\` lisible à côté.
- **Données simulées** : tout ce que produit le simulateur de nœuds ouvert porte \`simulated: true\`. Passez \`origin=real\` pour l'exclure.
- **CORS** est ouvert : les applications web peuvent appeler l'API directement.

L'API suit le versionnage sémantique ; cette documentation correspond à la [spécification OpenAPI 3.1](/v1/openapi.json).`,
    },
    "limits": {
      title: "Gérer les clés et les limites de débit",
      description: "Réglez le rythme de vos requêtes avec les en-têtes de limite et réessayez correctement après un 429.",
      body: `Sans clé : 30 requêtes par minute et 1 000 par jour par IP. Avec une clé gratuite (connectez-vous avec votre portefeuille sur [Clés d'API](/app/api)) : 300 par minute, 50 000 par jour. Lisez les en-têtes pour régler votre rythme ; après un \`429\`, attendez \`Retry-After\` secondes.

\`\`\`js JavaScript
async function get(url, key) {
  for (;;) {
    const response = await fetch(url, { headers: key ? { "X-API-Key": key } : {} });
    if (response.status !== 429) return response.json();
    await new Promise((resolve) => setTimeout(resolve, Number(response.headers.get("Retry-After")) * 1000));
  }
}
// X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset (s), X-ROInt-Tier on every response.
\`\`\`

\`\`\`python Python
from roint import Client

roint = Client(api_key="roint_...")   # retries 429 after Retry-After automatically
list(roint.nodes())
print(roint.rate_limit)               # the last X-RateLimit-* values
\`\`\`

Plus de détails dans [Limites de débit](/developers/rate-limits).`,
    },
    "verify-dataset": {
      title: "Vérifier un jeu de données quotidien",
      description: "Téléchargez le jeu de données ouvert d'une journée et vérifiez-le octet par octet avec le hachage enregistré sur Peaq.",
      body: `À la fin de chaque jour UTC, toutes ses lectures forment un seul CSV. Son SHA-256 est enregistré on-chain : le fichier que vous téléchargez peut donc être vérifié octet par octet.

\`\`\`bash Shell
curl -s https://roint.network/v1/datasets | jq '.data[0] | {day, sha256, tx: .commitment.txHash}'
curl -s -o day.csv https://roint.network/v1/datasets/2026-10-31
shasum -a 256 day.csv     # must equal sha256 above

# The commitment transaction's data is ROINT-DATASET:v1:<day>:<sha256>
# (v2 adds :<ipfs cid> when the file is pinned).
\`\`\`

\`\`\`python Python
from roint import Client

# Raises if the file's SHA-256 differs from the published (on-chain) hash.
Client().download_dataset("2026-10-31", path="day.csv")
\`\`\`

## Parquet {#parquet}

La version Parquet (\`?format=parquet\`) contient les mêmes lignes, typées. Ce n'est pas le fichier enregistré, mais la réponse porte les deux hachages : \`X-ROInt-SHA256\` (le fichier Parquet) et \`X-ROInt-CSV-SHA256\` (le CSV enregistré). Voir [Jeux de données](/developers/datasets).`,
    },
    "reward-root": {
      title: "Reconstruire une racine de récompenses",
      description: "Reconstruisez une racine quotidienne de récompenses tROINT à partir de sa liste publique et comparez-la au contrat sur Peaq.",
      body: `Une fois par jour, le total de tROINT gagné par chaque portefeuille devient une racine de Merkle sur le RewardDistributor. La liste complète est publique : reconstruisez l'arbre et comparez-le à la chaîne. Voir [Récompenses](/developers/rewards).

\`\`\`ts TypeScript
import { buildRewardTree, createAgungPublicClient, AGUNG_CONTRACTS, REWARD_DISTRIBUTOR_ABI } from "@roint/sdk";

const { data: epoch } = await (await fetch("https://roint.network/v1/rewards/epochs/1")).json();
const tree = buildRewardTree(epoch.entries.map((e) => ({ account: e.account, cumulative: BigInt(e.cumulative) })));
console.log("list builds the published root:", tree.root === epoch.root);

const chain = createAgungPublicClient();
const active = await chain.readContract({ address: AGUNG_CONTRACTS.rewardDistributor, abi: REWARD_DISTRIBUTOR_ABI, functionName: "activeEpoch" });
console.log("and it's the root on-chain:", active.root === epoch.root);
\`\`\`

\`\`\`python Python
from roint import Client
from roint.rewards import build_reward_tree   # pip install "roint[rewards]"

epoch = Client().reward_epoch(1)
assert build_reward_tree(epoch["entries"]).root == epoch["root"]
\`\`\``,
    },
    "readings-python": {
      title: "Analyser les lectures en Python",
      description: "Chargez les lectures d'un nœud dans pandas et rééchantillonnez-les, pagination et limites de débit comprises.",
      body: `Avec le SDK, une seule ligne suffit :

\`\`\`python
from roint import Client
from roint.frames import readings_frame   # pip install "roint[pandas]"

mq3 = readings_frame(Client(), "302babc01a8f7d64", sensor="MQ-3").raw.resample("15min").mean()
\`\`\`

## Sans le SDK {#without-the-sdk}

Parcourez les lectures page par page (jusqu'à 1 000 par page, sur des fenêtres de 7 jours au plus), en patientant poliment quand la limite de débit est atteinte :

\`\`\`python
import time, requests, pandas as pd

BASE = "https://roint.network/v1"
HEADERS = {"X-API-Key": "YOUR_API_KEY"}   # optional
rows, page = [], 1
while True:
    r = requests.get(f"{BASE}/nodes/302babc01a8f7d64/readings",
                     params={"sensor": "MQ-3", "page": page, "limit": 1000}, headers=HEADERS)
    if r.status_code == 429:
        time.sleep(int(r.headers["Retry-After"])); continue
    body = r.json()
    rows += body["data"]
    if page >= body["page"]["pages"]: break
    page += 1

df = pd.DataFrame(rows).assign(ts=lambda d: pd.to_datetime(d["ts"])).set_index("ts")
print(df["raw"].resample("15min").mean().tail())
\`\`\`

## Une journée entière d'un coup {#a-whole-day-at-once}

Pour des journées complètes, un jeu de données est plus rapide et coûte une seule requête :

\`\`\`python
from roint.frames import dataset_frame

day = dataset_frame(Client(), "2026-10-31")
real = day[~day.simulated & (day.quality == "ok")]
\`\`\``,
    },
    "real-vs-simulated": {
      title: "Données réelles et simulées",
      description: "Distinguez les cartes physiques du simulateur de nœuds ouvert, et filtrez dans un sens ou dans l'autre.",
      body: `En plus des cartes physiques, ROInt dispose d'un simulateur de nœuds ouvert, pour développer et tester outils et modèles avant que le réseau physique soit étendu. Les nœuds simulés utilisent les mêmes API et la même chaîne. Tout ce qu'ils produisent porte \`simulated: true\` sur les nœuds, les envois, les sessions et les lignes des jeux de données, et ils ne reçoivent jamais de récompenses réclamables.

Filtrez avec \`origin\` :

\`\`\`bash Shell
curl "https://roint.network/v1/nodes?origin=real"         # physical boards only
curl "https://roint.network/v1/uploads?origin=simulated"  # only the simulator
curl "https://roint.network/v1/sessions?origin=real&status=calibrated"
\`\`\`

\`\`\`python Python
from roint import Client

for node in Client().nodes(origin="real"):
    print(node["name"])
\`\`\`

> **Astuce:** Si vos résultats doivent provenir uniquement de matériel physique, passez toujours \`origin=real\`, même si le réseau n'a actuellement aucun nœud simulé.`,
    },
  },
};

export default t;
