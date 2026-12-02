FROM php:8.4-cli-alpine

# Install system dependencies, Node.js, npm, and PHP build dependencies
RUN apk add --no-cache \
    bash \
    curl \
    git \
    unzip \
    icu-libs \
    libpng \
    libjpeg-turbo \
    freetype \
    libzip \
    postgresql-libs \
    nodejs \
    npm \
    && apk add --no-cache --virtual .build-deps \
    $PHPIZE_DEPS \
    icu-dev \
    libpng-dev \
    libjpeg-turbo-dev \
    freetype-dev \
    libzip-dev \
    postgresql-dev \
    linux-headers \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
    pdo_pgsql \
    pgsql \
    gd \
    exif \
    zip \
    bcmath \
    pcntl \
    intl \
    && apk del .build-deps

# Install latest Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Ensure non-root UID:GID users have a writable HOME for composer/npm caches
ENV HOME=/tmp
ENV COMPOSER_HOME=/tmp/.composer

WORKDIR /opt/apps/tanirantai

EXPOSE 8000 5173

CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]
