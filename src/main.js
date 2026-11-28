import Phaser from 'phaser';

class MainScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainScene' });
  }

  preload() {
    // 1. Textura procedural cinza para plataformas e chão
    const graphics = this.make.graphics();
    graphics.fillStyle(0x334155);
    graphics.fillRect(0, 0, 32, 32);
    graphics.generateTexture('block', 32, 32);

    // 2. Spritesheet do jogador (32x48 por quadro, 9 quadros)
    this.load.spritesheet('dude', '/assets/dude.png', {
      frameWidth: 32,
      frameHeight: 48
    });    

    // 3. Spritesheet da moeda (32x32 por quadro, 6 quadros)
    this.load.spritesheet('coin', '/assets/coin.png', {
      frameWidth: 32,
      frameHeight: 32
    });    
  }

  create() {
    // A. Variável de controlo do pulo duplo e pontuação
    this.jumpCount = 0;
    this.score = 0;

    // Plataformas visuais estáticas (imagens simples)
    this.platforms = this.physics.add.staticGroup();
    this.platforms.create(400, 580, 'block').setScale(25, 1).refreshBody(); // Chão
    this.platforms.create(600, 420, 'block').setScale(6, 1).refreshBody();  // Dir
    this.platforms.create(150, 320, 'block').setScale(6, 1).refreshBody();  // Esq
    this.platforms.create(450, 270, 'block').setScale(5, 1).refreshBody();  // Centro rebaixado

    // Registro das animações da moeda e do jogador
    this.anims.create({
      key: 'spin',
      frames: this.anims.generateFrameNumbers('coin', { start: 0, end: 5 }),
      frameRate: 10,
      repeat: -1
    });

      this.anims.create({
      key: 'turn',
      frames: [{ key: 'dude', frame: 4 }],
      frameRate: 20
    });

    // Instancia o player e moedas no palco
    this.player = this.physics.add.sprite(100, 450, 'dude');
    this.player.play('turn');
    this.player.setBounce(0.1);
    this.player.setCollideWorldBounds(true);

    this.physics.add.collider(this.player, this.platforms);

    this.coins = this.physics.add.group({
      key: 'coin',
      repeat: 6,
      setXY: { x: 50, y: 0, stepX: 110 }
    });

    this.coins.getChildren().forEach((coin) => {
      coin.setBounceY(Phaser.Math.FloatBetween(0.3, 0.6)); // Efeito elástico ao bater
      coin.play('spin');
    });
    this.physics.add.collider(this.coins, this.platforms);
    
    

    // B. Novas animações de corrida do boneco
    this.anims.create({
      key: 'left',
      frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
      frameRate: 10,
      repeat: -1
    });

    this.anims.create({
      key: 'right',
      frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
      frameRate: 10,
      repeat: -1
    });

    // C. Coleta & Pontuação
   // Sensor de coleta (Overlap: jogador x moeda)
    this.physics.add.overlap(this.player, this.coins, this.collectCoin, null, this);

    // --- HUD (Interface de Usuário) ---
    this.scoreText = this.add.text(20, 20, 'Pontuação: 0', {
      fontSize: '24px',
      fill: '#ffffff',
      fontFamily: 'sans-serif',
      stroke: '#000000',
      strokeThickness: 3
    });

    this.helpText = this.add.text(20, 52, 'Setas: Mover/Pular | SHIFT: Correr | Pulo Duplo no Ar', {
      fontSize: '14px',
      fill: '#94a3b8',
      fontFamily: 'sans-serif'
    });


    // D. Mapeamento dos controles
    this.cursors = this.input.keyboard.createCursorKeys();
    this.shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
  
    
  }

  update() {
    // 1. Modificador de Sprint (Shift pressionado?)
    const isRunning = this.shiftKey.isDown;
    const speed = isRunning ? 340 : 180;
    const animRate = isRunning ? 16 : 9; // Frequência da animação dos pés

    // 2. Movimentação Horizontal e troca de animação
    if (this.cursors.left.isDown) {
      this.player.setVelocityX(-speed);
      this.player.anims.play('left', true);
      this.player.anims.msPerFrame = 1000 / animRate;
    } else if (this.cursors.right.isDown) {
      this.player.setVelocityX(speed);
      this.player.anims.play('right', true);
      this.player.anims.msPerFrame = 1000 / animRate;
    } else {
      this.player.setVelocityX(0);
      this.player.anims.play('turn');
    }

    // 3. Reseta o contador de pulo quando toca em qualquer plataforma
    if (this.player.body.touching.down) {
      this.jumpCount = 0;
    }

    // 4. Salto com clique único (JustDown) e suporte a Pulo Duplo
    const justPressedUp = Phaser.Input.Keyboard.JustDown(this.cursors.up);
    if (justPressedUp && this.jumpCount < 2) {
      // Se estiver a correr, o impulso vertical é superior
      const jumpImpulse = isRunning ? -470 : -410;
      this.player.setVelocityY(jumpImpulse);
      this.jumpCount++;
    }
  }

  // Callback acionado no overlap entre player e moeda
  collectCoin(player, coin) {
    coin.disableBody(true, true);
    this.score += 10;
    this.scoreText.setText(`Pontuação: ${this.score}`);

    // Respawn automático quando todas as moedas forem coletadas
    if (this.coins.countActive(true) === 0) {
      this.coins.getChildren().forEach((c) => {
        c.enableBody(true, c.x, 0, true, true);
        c.play('spin');
      });
    }
  }  
}

const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'game-container',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 650 },
      debug: false // Mude para true se quiser exibir os hitboxes
    }
  },
  scene: [MainScene]
};

new Phaser.Game(config);