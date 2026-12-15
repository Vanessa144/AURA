-- =====================================================================
-- AURA – Organização Inteligente
-- Script de criação do banco de dados (MySQL 8+ / MariaDB 10.5+)
--
-- Como executar:
--   mysql -u root -p < database/schema.sql
--
-- Senhas NÃO são guardadas em texto puro: a coluna senha_hash recebe o
-- hash Argon2 gerado pela API (argon2-cffi). Contas que entram somente
-- pelo Google ficam com senha_hash NULL e google_sub preenchido.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS aura
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE aura;

-- ---------------------------------------------------------------------
-- Usuárias (RF001: um único tipo de conta | RF002: acesso via Google)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome        VARCHAR(120)  NOT NULL,
  email       VARCHAR(255)  NOT NULL,
  senha_hash  VARCHAR(255)  NULL,
  google_sub  VARCHAR(64)   NULL,
  avatar_url  VARCHAR(500)  NULL,
  criado_em   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_email (email),
  UNIQUE KEY uq_usuarios_google_sub (google_sub),
  CONSTRAINT chk_usuarios_credencial
    CHECK (senha_hash IS NOT NULL OR google_sub IS NOT NULL)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Categorias (RF009): trabalho, faculdade/escola e vida pessoal
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categorias (
  id     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  chave  VARCHAR(30)  NOT NULL,
  nome   VARCHAR(60)  NOT NULL,
  cor    CHAR(7)      NOT NULL,
  ordem  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categorias_chave (chave)
) ENGINE=InnoDB;

INSERT INTO categorias (chave, nome, cor, ordem) VALUES
  ('trabalho',  'Trabalho',          '#5E8A6E', 1),
  ('faculdade', 'Faculdade/Escola',  '#8E73B5', 2),
  ('pessoal',   'Vida pessoal',      '#D69A5B', 3)
ON DUPLICATE KEY UPDATE nome = VALUES(nome), cor = VALUES(cor), ordem = VALUES(ordem);

-- ---------------------------------------------------------------------
-- Atividades (RF003 a RF008)
--   RF003 agenda diária em blocos de tempo  -> data + hora_inicio/hora_fim
--   RF004/005/006 cadastrar, editar, excluir -> CRUD na API
--   RF007 horários de início e término       -> hora_inicio / hora_fim
--   RF008 concluir                           -> status = 'feito'
-- O status também alimenta o quadro de tarefas (a fazer / fazendo / feito).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS atividades (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id    INT UNSIGNED NOT NULL,
  categoria_id  INT UNSIGNED NOT NULL,
  titulo        VARCHAR(150)  NOT NULL,
  descricao     VARCHAR(1000) NULL,
  `data`        DATE          NOT NULL,
  hora_inicio   TIME          NULL,
  hora_fim      TIME          NULL,
  status        ENUM('a_fazer','fazendo','feito') NOT NULL DEFAULT 'a_fazer',
  concluida_em  DATETIME      NULL,
  criado_em     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_atividades_usuario_data (usuario_id, `data`),
  KEY idx_atividades_usuario_status (usuario_id, status),
  KEY idx_atividades_usuario_categoria (usuario_id, categoria_id),
  CONSTRAINT fk_atividades_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
  CONSTRAINT fk_atividades_categoria
    FOREIGN KEY (categoria_id) REFERENCES categorias (id) ON DELETE RESTRICT,
  CONSTRAINT chk_atividades_horario
    CHECK (
      (hora_inicio IS NULL AND hora_fim IS NULL)
      OR (hora_inicio IS NOT NULL AND hora_fim IS NOT NULL AND hora_fim > hora_inicio)
    )
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Check-in de nível de energia (RF010 a RF012)
-- Guarda as respostas do dia; as recomendações de horários de estudo,
-- quantidade de tarefas e pausas são calculadas pela API a partir delas.
-- Um check-in por usuária por dia (refazer atualiza o do dia).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS checkins_energia (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id      INT UNSIGNED NOT NULL,
  `data`          DATE         NOT NULL,
  horas_sono      DECIMAL(3,1) NOT NULL,
  qualidade_sono  TINYINT UNSIGNED NOT NULL,
  energia         TINYINT UNSIGNED NOT NULL,
  foco            TINYINT UNSIGNED NOT NULL,
  estresse        TINYINT UNSIGNED NOT NULL,
  periodo_rende   ENUM('manha','tarde','noite') NOT NULL,
  pontuacao       TINYINT UNSIGNED NOT NULL,
  nivel           ENUM('baixa','media','alta') NOT NULL,
  criado_em       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_checkin_usuario_dia (usuario_id, `data`),
  CONSTRAINT fk_checkin_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
  CONSTRAINT chk_checkin_escalas CHECK (
    qualidade_sono BETWEEN 1 AND 5 AND energia BETWEEN 1 AND 5
    AND foco BETWEEN 1 AND 5 AND estresse BETWEEN 1 AND 5
    AND horas_sono BETWEEN 0 AND 14
  )
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- (Opcional) Usuário do banco exclusivo para a API – troque a senha!
-- ---------------------------------------------------------------------
-- CREATE USER 'aura_user'@'localhost' IDENTIFIED BY 'troque_esta_senha';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON aura.* TO 'aura_user'@'localhost';
-- FLUSH PRIVILEGES;
