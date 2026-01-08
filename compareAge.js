import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  RekognitionClient,
  DetectFacesCommand,
} from '@aws-sdk/client-rekognition';

// Hakee nykyisen tiedoston polun ja määrittää hakemiston polun (__dirname).
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Rekognition clientin luominen, hakee tunnukset .env tiedostosta
const client = new RekognitionClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    sessionToken: process.env.AWS_SESSION_TOKEN,
  },
});

//Funktio hakee kuvan ikähaarukan
async function getAgeRange(imagePath) {
  //lukee kuvan tiedot
  const imageBytes = fs.readFileSync(imagePath);

  //lähettää kuvan rekognition palveluun
  const command = new DetectFacesCommand({
    Image: { Bytes: imageBytes },
    Attributes: ['ALL'],
  });

  try {
    //komennon lähetys AWS:n päähän
    const response = await client.send(command);
    //virheen käsittely jos kuvasta ei löydy kasvoja
    if (response.FaceDetails.length === 0) {
      console.log(`No face detected in ${imagePath}`);
      return null;
    }

    //palauttaa kasvojen ikähaarukan
    const face = response.FaceDetails[0];
    return face.AgeRange;
  } catch (err) {
    console.error(`Error processing ${imagePath}:`, err);
    return null;
  }
}

//Funktio vertailee henkilöiden ikähaarukoita
async function compareAges() {
  //kuvien tiedostopolut
  const person1Path = path.join(__dirname, 'images/person1.jpg');
  const person2Path = path.join(__dirname, 'images/person2.jpg');
  //haetaan molempien ikähaarukat
  const age1 = await getAgeRange(person1Path);
  const age2 = await getAgeRange(person2Path);

  //tarkistetaan, että molemmilta löytyy ikähaarukat
  if (age1 && age2) {
    console.log(`Person 1: ${age1.Low}–${age1.High} years`);
    console.log(`Person 2: ${age2.Low}–${age2.High} years`);

    //henkilöiden keski-iän määritys
    const avg1 = (age1.Low + age1.High) / 2;
    const avg2 = (age2.Low + age2.High) / 2;

    //keski-ikien vertailu, tulostaa tuloksen kumpi on vanhempi
    if (avg1 > avg2) {
      console.log('Person 1 is estimated to be older.');
    } else if (avg2 > avg1) {
      console.log('Person 2 is estimated to be older.');
    } else {
      console.log('Both people are estimated to be around the same age.');
    }
  }
}

compareAges();
