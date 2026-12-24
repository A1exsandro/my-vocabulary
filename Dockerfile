# Build
# Static output (same on every platform): build once on the build machine.
FROM --platform=$BUILDPLATFORM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Public values: Vite embeds them in the JavaScript sent to the browser.
# Never add a secret here. Override with --build-arg for another environment.
ARG VITE_KEYCLOAK_URL=https://keycloak.nst.art.br
ARG VITE_REALM=Vocabulary
ARG VITE_CLIENT_ID=vocabulary-app
ARG VITE_BASE_URL_API=https://api.vocabulary.nst.art.br
RUN npm run build

# Runtime
FROM nginx:alpine

COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
