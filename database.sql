-- ============================================================
-- MUNDIAL 2026 - Base de Datos Completa
-- Compatible con MySQL 5.7+ / MariaDB 10.3+
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ------------------------------------------------------------
-- TABLAS
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS usuarios (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  nombre      VARCHAR(100)  NOT NULL,
  telefono    VARCHAR(20)   NOT NULL,
  email       VARCHAR(120)  NOT NULL UNIQUE,
  password    VARCHAR(255)  NOT NULL,
  puntos      INT           DEFAULT 0,
  es_admin    TINYINT(1)    DEFAULT 0,
  created_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS grupos (
  id     INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(2) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS equipos (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  nombre    VARCHAR(100) NOT NULL,
  bandera   VARCHAR(10)  DEFAULT '',   -- emoji de bandera
  grupo_id  INT          NOT NULL,
  FOREIGN KEY (grupo_id) REFERENCES grupos(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS partidos (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  fase        ENUM('grupos','16avos','8avos','cuartos','semifinal','tercer_puesto','final') NOT NULL,
  grupo       VARCHAR(2)   DEFAULT NULL,
  num_partido INT          DEFAULT NULL,     -- número FIFA (73-104 para eliminatorias)
  equipo1_id  INT          DEFAULT NULL,
  equipo2_id  INT          DEFAULT NULL,
  descripcion VARCHAR(200) DEFAULT NULL,     -- ej: "1º Grupo A v 2º Grupo B"
  estadio     VARCHAR(100) DEFAULT NULL,
  fecha       DATETIME     NOT NULL,
  goles1      INT          DEFAULT NULL,
  goles2      INT          DEFAULT NULL,
  bloqueado   TINYINT(1)   DEFAULT 0,        -- 1 = no se aceptan más pronósticos
  FOREIGN KEY (equipo1_id) REFERENCES equipos(id),
  FOREIGN KEY (equipo2_id) REFERENCES equipos(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS predicciones (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id       INT NOT NULL,
  partido_id       INT NOT NULL,
  pred_goles1      INT NOT NULL,
  pred_goles2      INT NOT NULL,
  puntos_otorgados INT DEFAULT 0,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_usuario_partido (usuario_id, partido_id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  FOREIGN KEY (partido_id) REFERENCES partidos(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- DATOS: GRUPOS
-- ------------------------------------------------------------

INSERT INTO grupos (nombre) VALUES
('A'),('B'),('C'),('D'),('E'),('F'),
('G'),('H'),('I'),('J'),('K'),('L');

-- ------------------------------------------------------------
-- DATOS: EQUIPOS (con emojis de banderas)
-- ------------------------------------------------------------

INSERT INTO equipos (nombre, bandera, grupo_id) VALUES
-- Grupo A
('México',              '🇲🇽', 1),
('Sudáfrica',           '🇿🇦', 1),
('República de Corea',  '🇰🇷', 1),
('República Checa',     '🇨🇿', 1),
-- Grupo B
('Canadá',              '🇨🇦', 2),
('Bosnia y Herzegovina','🇧🇦', 2),
('Catar',               '🇶🇦', 2),
('Suiza',               '🇨🇭', 2),
-- Grupo C
('Brasil',              '🇧🇷', 3),
('Marruecos',           '🇲🇦', 3),
('Haití',               '🇭🇹', 3),
('Escocia',             '🏴󠁧󠁢󠁳󠁣󠁴󠁿', 3),
-- Grupo D
('Estados Unidos',      '🇺🇸', 4),
('Paraguay',            '🇵🇾', 4),
('Australia',           '🇦🇺', 4),
('Turquía',             '🇹🇷', 4),
-- Grupo E
('Alemania',            '🇩🇪', 5),
('Curaçao',             '🇨🇼', 5),
('Costa de Marfil',     '🇨🇮', 5),
('Ecuador',             '🇪🇨', 5),
-- Grupo F
('Países Bajos',        '🇳🇱', 6),
('Japón',               '🇯🇵', 6),
('Suecia',              '🇸🇪', 6),
('Túnez',               '🇹🇳', 6),
-- Grupo G
('Bélgica',             '🇧🇪', 7),
('Egipto',              '🇪🇬', 7),
('Irán',                '🇮🇷', 7),
('Nueva Zelanda',       '🇳🇿', 7),
-- Grupo H
('España',              '🇪🇸', 8),
('Cabo Verde',          '🇨🇻', 8),
('Arabia Saudí',        '🇸🇦', 8),
('Uruguay',             '🇺🇾', 8),
-- Grupo I
('Francia',             '🇫🇷', 9),
('Senegal',             '🇸🇳', 9),
('Irak',                '🇮🇶', 9),
('Noruega',             '🇳🇴', 9),
-- Grupo J
('Argentina',           '🇦🇷', 10),
('Argelia',             '🇩🇿', 10),
('Austria',             '🇦🇹', 10),
('Jordania',            '🇯🇴', 10),
-- Grupo K
('Portugal',            '🇵🇹', 11),
('RD Congo',            '🇨🇩', 11),
('Uzbekistán',          '🇺🇿', 11),
('Colombia',            '🇨🇴', 11),
-- Grupo L
('Inglaterra',          '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 12),
('Croacia',             '🇭🇷', 12),
('Ghana',               '🇬🇭', 12),
('Panamá',              '🇵🇦', 12);

-- ------------------------------------------------------------
-- DATOS: PARTIDOS - FASE DE GRUPOS
-- Horarios en UTC-5 (Eastern Time) → guardamos en UTC
-- ------------------------------------------------------------

-- Nota: los IDs de equipos corresponden al orden de inserción arriba:
-- México=1, Sudáfrica=2, Corea=3, Chequia=4
-- Canadá=5, Bosnia=6, Catar=7, Suiza=8
-- Brasil=9, Marruecos=10, Haití=11, Escocia=12
-- EEUU=13, Paraguay=14, Australia=15, Turquía=16
-- Alemania=17, Curaçao=18, C.Marfil=19, Ecuador=20
-- PBajos=21, Japón=22, Suecia=23, Túnez=24
-- Bélgica=25, Egipto=26, Irán=27, NZelanda=28
-- España=29, C.Verde=30, A.Saudí=31, Uruguay=32
-- Francia=33, Senegal=34, Irak=35, Noruega=36
-- Argentina=37, Argelia=38, Austria=39, Jordania=40
-- Portugal=41, RDCongo=42, Uzbekistán=43, Colombia=44
-- Inglaterra=45, Croacia=46, Ghana=47, Panamá=48

-- Jornada 1
INSERT INTO partidos (fase, grupo, equipo1_id, equipo2_id, estadio, fecha) VALUES
('grupos','A', 1, 2, 'Estadio Ciudad de México',    '2026-06-11 20:00:00'),
('grupos','A', 3, 4, 'Estadio Guadalajara',          '2026-06-12 03:00:00'),
('grupos','B', 5, 6, 'Estadio Toronto',              '2026-06-12 20:00:00'),
('grupos','D',13,14, 'Estadio Los Ángeles',           '2026-06-13 02:00:00'),
('grupos','B', 7, 8, 'Estadio San Francisco',        '2026-06-13 20:00:00'),
('grupos','C', 9,10, 'Estadio Nueva York NJ',        '2026-06-13 23:00:00'),
('grupos','C',11,12, 'Estadio Boston',               '2026-06-14 02:00:00'),
('grupos','D',15,16, 'Estadio BC Place Vancouver',   '2026-06-14 05:00:00'),
('grupos','E',17,18, 'Estadio Houston',              '2026-06-14 18:00:00'),
('grupos','F',21,22, 'Estadio Dallas',               '2026-06-14 21:00:00'),
('grupos','E',19,20, 'Estadio Filadelfia',           '2026-06-15 00:00:00'),
('grupos','F',23,24, 'Estadio Monterrey',            '2026-06-15 03:00:00'),
('grupos','H',29,30, 'Estadio Atlanta',              '2026-06-15 17:00:00'),
('grupos','G',25,26, 'Estadio Seattle',              '2026-06-15 20:00:00'),
('grupos','H',31,32, 'Estadio Miami',                '2026-06-15 23:00:00'),
('grupos','G',27,28, 'Estadio Los Ángeles',           '2026-06-16 02:00:00'),
('grupos','I',33,34, 'Estadio Nueva York NJ',        '2026-06-16 20:00:00'),
('grupos','I',35,36, 'Estadio Boston',               '2026-06-16 23:00:00'),
('grupos','J',37,38, 'Estadio Kansas City',          '2026-06-17 02:00:00'),
('grupos','J',39,40, 'Estadio San Francisco',        '2026-06-17 05:00:00'),
('grupos','K',41,42, 'Estadio Houston',              '2026-06-17 18:00:00'),
('grupos','L',45,46, 'Estadio Dallas',               '2026-06-17 21:00:00'),
('grupos','L',47,48, 'Estadio Toronto',              '2026-06-18 00:00:00'),
('grupos','K',43,44, 'Estadio Ciudad de México',     '2026-06-18 03:00:00'),

-- Jornada 2
('grupos','A', 4, 2, 'Estadio Atlanta',              '2026-06-18 17:00:00'),
('grupos','B', 8, 6, 'Estadio Los Ángeles',           '2026-06-18 20:00:00'),
('grupos','B', 5, 7, 'Estadio BC Place Vancouver',   '2026-06-18 23:00:00'),
('grupos','A', 1, 3, 'Estadio Guadalajara',          '2026-06-19 02:00:00'),
('grupos','D',13,15, 'Estadio Seattle',              '2026-06-19 20:00:00'),
('grupos','C',12,10, 'Estadio Boston',               '2026-06-19 23:00:00'),
('grupos','C', 9,11, 'Estadio Filadelfia',           '2026-06-20 02:00:00'),
('grupos','D',16,14, 'Estadio San Francisco',        '2026-06-20 05:00:00'),
('grupos','F',21,23, 'Estadio Houston',              '2026-06-20 18:00:00'),
('grupos','E',17,19, 'Estadio Toronto',              '2026-06-20 21:00:00'),
('grupos','E',20,18, 'Estadio Kansas City',          '2026-06-21 03:00:00'),
('grupos','F',24,22, 'Estadio Monterrey',            '2026-06-21 05:00:00'),
('grupos','H',29,31, 'Estadio Atlanta',              '2026-06-21 17:00:00'),
('grupos','G',25,27, 'Estadio Los Ángeles',           '2026-06-21 20:00:00'),
('grupos','H',32,30, 'Estadio Miami',                '2026-06-21 23:00:00'),
('grupos','G',28,26, 'Estadio BC Place Vancouver',   '2026-06-22 02:00:00'),
('grupos','J',37,39, 'Estadio Dallas',               '2026-06-22 18:00:00'),
('grupos','I',33,35, 'Estadio Filadelfia',           '2026-06-22 22:00:00'),
('grupos','I',36,34, 'Estadio Nueva York NJ',        '2026-06-23 01:00:00'),
('grupos','J',40,38, 'Estadio San Francisco',        '2026-06-23 04:00:00'),
('grupos','K',41,43, 'Estadio Houston',              '2026-06-23 18:00:00'),
('grupos','L',45,47, 'Estadio Boston',               '2026-06-23 21:00:00'),
('grupos','L',48,46, 'Estadio Toronto',              '2026-06-24 00:00:00'),
('grupos','K',44,42, 'Estadio Guadalajara',          '2026-06-24 03:00:00'),

-- Jornada 3
('grupos','B', 8, 5, 'Estadio BC Place Vancouver',   '2026-06-24 20:00:00'),
('grupos','B', 6, 7, 'Estadio Seattle',              '2026-06-24 20:00:00'),
('grupos','C',12, 9, 'Estadio Miami',                '2026-06-24 23:00:00'),
('grupos','C',10,11, 'Estadio Atlanta',              '2026-06-24 23:00:00'),
('grupos','A', 4, 1, 'Estadio Ciudad de México',     '2026-06-25 02:00:00'),
('grupos','A', 2, 3, 'Estadio Monterrey',            '2026-06-25 02:00:00'),
('grupos','E',18,19, 'Estadio Filadelfia',           '2026-06-25 21:00:00'),
('grupos','E',20,17, 'Estadio Nueva York NJ',        '2026-06-25 21:00:00'),
('grupos','F',22,23, 'Estadio Dallas',               '2026-06-26 00:00:00'),
('grupos','F',24,21, 'Estadio Kansas City',          '2026-06-26 00:00:00'),
('grupos','D',16,13, 'Estadio Los Ángeles',           '2026-06-26 03:00:00'),
('grupos','D',14,15, 'Estadio San Francisco',        '2026-06-26 03:00:00'),
('grupos','I',36,33, 'Estadio Boston',               '2026-06-26 20:00:00'),
('grupos','I',34,35, 'Estadio Toronto',              '2026-06-26 20:00:00'),
('grupos','H',30,31, 'Estadio Houston',              '2026-06-27 01:00:00'),
('grupos','H',32,29, 'Estadio Guadalajara',          '2026-06-27 01:00:00'),
('grupos','G',26,27, 'Estadio Seattle',              '2026-06-27 04:00:00'),
('grupos','G',28,25, 'Estadio BC Place Vancouver',   '2026-06-27 04:00:00'),
('grupos','L',48,45, 'Estadio Nueva York NJ',        '2026-06-27 22:00:00'),
('grupos','L',46,47, 'Estadio Filadelfia',           '2026-06-27 22:00:00'),
('grupos','K',44,41, 'Estadio Miami',                '2026-06-28 00:30:00'),
('grupos','K',42,43, 'Estadio Atlanta',              '2026-06-28 00:30:00'),
('grupos','J',38,39, 'Estadio Kansas City',          '2026-06-28 03:00:00'),
('grupos','J',40,37, 'Estadio Dallas',               '2026-06-28 03:00:00');

-- ------------------------------------------------------------
-- PARTIDOS ELIMINATORIOS (sin equipos definidos aún)
-- ------------------------------------------------------------

INSERT INTO partidos (fase, num_partido, descripcion, estadio, fecha) VALUES
('16avos', 73, '2º Grupo A vs 2º Grupo B',              'Estadio Los Ángeles',        '2026-06-28 20:00:00'),
('16avos', 74, '1º Grupo E vs 3º Grupo A/B/C/D/F',      'Estadio Boston',             '2026-06-29 20:00:00'),
('16avos', 75, '1º Grupo F vs 2º Grupo C',              'Estadio Monterrey',          '2026-06-29 23:00:00'),
('16avos', 76, '1º Grupo C vs 2º Grupo F',              'Estadio Houston',            '2026-06-30 02:00:00'),
('16avos', 77, '1º Grupo I vs 3º Grupo C/D/F/G/H',      'Estadio Nueva York NJ',      '2026-06-30 20:00:00'),
('16avos', 78, '2º Grupo E vs 2º Grupo I',              'Estadio Dallas',             '2026-06-30 23:00:00'),
('16avos', 79, '1º Grupo A vs 3º Grupo C/E/F/H/I',      'Estadio Ciudad de México',   '2026-07-01 02:00:00'),
('16avos', 80, '1º Grupo L vs 3º Grupo E/H/I/J/K',      'Estadio Atlanta',            '2026-07-01 20:00:00'),
('16avos', 81, '1º Grupo D vs 3º Grupo B/E/F/I/J',      'Estadio San Francisco',      '2026-07-01 23:00:00'),
('16avos', 82, '1º Grupo G vs 3º Grupo A/E/H/I/J',      'Estadio Seattle',            '2026-07-02 02:00:00'),
('16avos', 83, '2º Grupo K vs 2º Grupo L',              'Estadio Toronto',            '2026-07-02 20:00:00'),
('16avos', 84, '1º Grupo H vs 2º Grupo J',              'Estadio Los Ángeles',        '2026-07-02 23:00:00'),
('16avos', 85, '1º Grupo B vs 3º Grupo E/F/G/I/J',      'Estadio BC Place Vancouver', '2026-07-03 02:00:00'),
('16avos', 86, '1º Grupo J vs 2º Grupo H',              'Estadio Miami',              '2026-07-03 20:00:00'),
('16avos', 87, '1º Grupo K vs 3º Grupo D/E/I/J/L',      'Estadio Kansas City',        '2026-07-03 23:00:00'),
('16avos', 88, '2º Grupo D vs 2º Grupo G',              'Estadio Dallas',             '2026-07-04 02:00:00'),

('8avos',  89, 'Ganador P74 vs Ganador P77',             'Estadio Filadelfia',         '2026-07-04 20:00:00'),
('8avos',  90, 'Ganador P73 vs Ganador P75',             'Estadio Houston',            '2026-07-04 23:00:00'),
('8avos',  91, 'Ganador P76 vs Ganador P78',             'Estadio Nueva York NJ',      '2026-07-05 20:00:00'),
('8avos',  92, 'Ganador P79 vs Ganador P80',             'Estadio Ciudad de México',   '2026-07-05 23:00:00'),
('8avos',  93, 'Ganador P83 vs Ganador P84',             'Estadio Dallas',             '2026-07-06 20:00:00'),
('8avos',  94, 'Ganador P81 vs Ganador P82',             'Estadio Seattle',            '2026-07-06 23:00:00'),
('8avos',  95, 'Ganador P86 vs Ganador P88',             'Estadio Atlanta',            '2026-07-07 20:00:00'),
('8avos',  96, 'Ganador P85 vs Ganador P87',             'Estadio BC Place Vancouver', '2026-07-07 23:00:00'),

('cuartos',97, 'Ganador P89 vs Ganador P90',             'Estadio Boston',             '2026-07-09 20:00:00'),
('cuartos',98, 'Ganador P93 vs Ganador P94',             'Estadio Los Ángeles',        '2026-07-10 20:00:00'),
('cuartos',99, 'Ganador P91 vs Ganador P92',             'Estadio Miami',              '2026-07-11 20:00:00'),
('cuartos',100,'Ganador P95 vs Ganador P96',             'Estadio Kansas City',        '2026-07-11 23:00:00'),

('semifinal',101,'Ganador P97 vs Ganador P98',           'Estadio Dallas',             '2026-07-14 20:00:00'),
('semifinal',102,'Ganador P99 vs Ganador P100',          'Estadio Atlanta',            '2026-07-15 20:00:00'),

('tercer_puesto',103,'Perdedor P101 vs Perdedor P102',   'Estadio Miami',              '2026-07-18 20:00:00'),
('final',        104,'Gran Final Mundial 2026',           'Estadio Nueva York NJ',      '2026-07-19 20:00:00');

SET FOREIGN_KEY_CHECKS = 1;
