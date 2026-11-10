-- categorías de cliente (el registro asigna 'regular')
INSERT INTO categoria_cliente VALUES ('regular'), ('frecuente') ON CONFLICT DO NOTHING;