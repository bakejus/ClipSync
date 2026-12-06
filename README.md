# ClipSync – Interaktyvi vaizdo įrašų ir medijos komentarų platforma

## Viešos nuorodos
* **Veikianti aplikacija:** https://clipsync-1-7bij.onrender.com
* **REST API ir Swagger UI dokumentacija:** https://clipsync-heam.onrender.com/api-docs
* **OpenAPI specifikacija:** [`api-spec.yaml`](./api-spec.yaml)

## 1. Sprendžiamo uždavinio aprašymas

### 1.1. Sistemos paskirtis
Sukurti šiuolaikišką saityno taikomąją programą, kuri leidžia vartotojams talpinti vaizdo įrašus, juos komentuoti bei prie komentarų pridėti savo nuotraukas arba trumpus vaizdo klipus. Sistema užtikrina duomenų bazės integraciją, saugią autentifikaciją, hierarchinį duomenų filtravimą bei patogią grafinę vartotojo sąsają, pasiekiamą per naršyklę.

### 1.2. Funkciniai reikalavimai ir taikomosios srities objektai
Sistemoje realizuoti trys tarpusavyje prasminiu ir hierarchiniu ryšiu susieti objektai (`Video -> Comment -> Clip`):
1. **Vaizdo įrašas (`Video`)** – pagrindinis sistemos objektas.
2. **Komentaras (`Comment`)** – priklauso konkrečiam vaizdo įrašui.
3. **Klipas / medijos priedas (`Clip`)** – priklauso konkrečiam komentarui (`image` arba `video_clip`).

**Rolės:**
* **Svečias (Guest)** – gali naršyti ir peržiūrėti vaizdo įrašus, komentarus bei klipus.
* **Narys (Member)** – gali įkelti vaizdo įrašus, rašyti komentarus, pridėti klipus bei valdyti savo sukurtą turinį.
* **Administratorius (Admin)** – turi visišką prieigą prie sistemos, gali keisti, šalinti bet kokį netinkamą turinį.

---

## 2. Pasirinktos technologijos
* **Frontend:** HTML5, CSS3, Vanilla JavaScript 
* **Backend:** Node.js, Express.js (REST API)
* **Autentifikacija ir saugumas:** JWT (*Access* 15 min. + *Refresh* 7 d. žetonai), `bcrypt` slaptažodžių maiša
* **Duomenų bazė:** PostgreSQL 16 (lokaliai per Docker, viešai – Render PostgreSQL)
* **Dokumentacija:** OpenAPI 3.0 (`api-spec.yaml` + Swagger UI)
* **Hosting:** Render (*Static Site*, *Web Service*, *Managed PostgreSQL*)
* **Testavimas:** Postman

---

## 3. Realizuoti REST API metodai

### Auth ir Users (Autentifikacija ir naudotojai)
* `POST /api/auth/register` – Naujo naudotojo registracija (`201`, `409`, `422`)
* `POST /api/auth/login` – Prisijungimas ir Access / Refresh žetonų gavimas (`200`, `401`)
* `POST /api/auth/refresh` – Access žetono atnaujinimas naudojant Refresh žetoną (`200`, `401`, `403`)
* `POST /api/auth/logout` – Atsijungimas ir Refresh žetono panaikinimas (`200`, `401`)
* `GET /api/users` – Visų registruotų naudotojų sąrašas, tik *Admin* rolei (`200`, `401`, `403`)

### Videos (Vaizdo įrašai)
* `GET /api/videos` – Grąžina visų vaizdo įrašų sąrašą (`200 OK`)
* `GET /api/videos/{id}` – Grąžina vieną vaizdo įrašą pagal ID (`200 OK`, `400`, `404`)
* `POST /api/videos` – Sukuria naują vaizdo įrašą (`201 Created`, `422`)
* `PUT /api/videos/{id}` – Atnaujina vaizdo įrašą (`200 OK`, `400`, `404`, `422`)
* `DELETE /api/videos/{id}` – Ištrina vaizdo įrašą (`204 No Content`, `400`, `404`)
* `GET /api/videos/{id}/dashboard` – Vaizdo įrašo suvestinė, apjungianti Video, Comments ir Clips (`200 OK`, `400`, `404`)

### Comments (Komentarai – hierarchiniai ryšiai su Video)
* `GET /api/videos/{videoId}/comments` – Grąžina visus konkretaus video komentarus (`200 OK`, `400`, `404`)
* `GET /api/comments/{id}` – Grąžina konkretų komentarą pagal ID (`200 OK`, `400`, `404`)
* `POST /api/videos/{videoId}/comments` – Sukuria komentarą konkrečiam video (`201 Created`, `400`, `404`, `422`)
* `PUT /api/comments/{id}` – Atnaujina komentarą (`200 OK`, `400`, `404`, `422`)
* `DELETE /api/comments/{id}` – Ištrina komentarą (`204 No Content`, `400`, `404`)

### Clips (Medijos klipai – hierarchiniai ryšiai su Comment)
* `GET /api/comments/{commentId}/clips` – Grąžina visus konkretaus komentaro klipus (`200 OK`, `400`, `404`)
* `GET /api/clips/{id}` – Grąžina konkretų klipą pagal ID (`200 OK`, `400`, `404`)
* `POST /api/comments/{commentId}/clips` – Prideda klipą prie konkretaus komentaro (`201 Created`, `400`, `404`, `422`)
* `PUT /api/clips/{id}` – Atnaujina klipą (`200 OK`, `400`, `404`, `422`)
* `DELETE /api/clips/{id}` – Ištrina klipą (`204 No Content`, `400`, `404`)

---

## 4. Projekto paleidimo instrukcija

1. **Paleiskite PostgreSQL duomenų bazę su Docker:**
   ```bash
   docker compose up -d
   ```
2. **Įdiekite Backend priklausomybes ir paleiskite serverį:**
	```bash
	cd backend
	npm install
	node server.js
	```
3. **Atidarykite frontend/index.html per naršyklę**
4. **OpenAPI (Swagger) dokumentacija pasiekiama adresu:**
	```bash
	http://localhost:3000/api-docs
	```
5. **Testavimas:**
	Importuokite
	```bash 
	ClipSync_Postman_Collection.json
	```
	į Postman ir paleiskite per Collection Runner
