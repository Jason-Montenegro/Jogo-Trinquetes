# Instalación y prueba local

En Ubuntu, necesitas Docker con Compose y npm. Desde la raíz del repositorio prepara los archivos de configuración:

```bash
cp -n .env.example .env
cp -n backend/.env.example backend/.env
cp -n frontend/.env.example frontend/.env
```

Edita `.env` y sustituye las contraseñas de ejemplo. En `backend/.env` asigna a `JWT_SECRET` una cadena generada con `openssl rand -hex 32`. Conserva las URL de ejemplo en `frontend/.env` para una instalación local.

```bash
docker compose up -d --build
npm run db:init
```

Abre [la tienda](http://localhost:3000). El backend escucha en el puerto 8000 y PostgreSQL en el 5432 local.

En una base recién inicializada, puedes cargar datos ficticios para los reportes:

```bash
npm run db:seed -- caso_reportes
```

Inicia sesión como `admin_reportes` o `reporte_1` con la contraseña local de prueba `Prueba123!`. El caso genera 36 clientes y 240 pedidos repartidos durante 120 días. En Reportes, amplía el rango a los últimos cuatro meses para ver todo el conjunto.

Si ya tienes una base con datos, actualízala con `npm run db:migrate` y reinicia el backend con `docker compose restart backend`.

Para revisar errores, ejecuta `docker compose logs --tail=100 backend frontend database`. Para detener el entorno y conservar los datos, usa `docker compose down`.
