import mongoose from 'mongoose';

export async function connectDatabase() {
  try {
    const mongoOptions = {};

    if (process.env.MONGO_TLS_ALLOW_INVALID === 'true') {
      mongoOptions.tlsAllowInvalidCertificates = true;
    }

    await mongoose.connect(
      process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/banco_app',
      mongoOptions
    );

    console.log('✅ Banco de dados conectado com sucesso!');
  } catch (error) {
    console.error('❌ Erro ao conectar ao banco:', error.message);
    process.exit(1);
  }
}
