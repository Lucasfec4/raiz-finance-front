import React, { useEffect, useState } from 'react';
import { Leaf, ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLocation, useNavigate } from 'react-router-dom';
import { authService } from '@/services/authService';
import { clearAuthToken } from '@/services/api';

type AuthMode = 'login' | 'signup' | 'forgot' | 'verify' | 'reset';

interface AuthRouteState {
  email?: string;
  token?: string;
  message?: string;
}

function getModeFromPath(pathname: string): AuthMode {
  switch (pathname) {
    case '/cadastro':
      return 'signup';
    case '/esqueci-senha':
      return 'forgot';
    case '/verificar-codigo':
      return 'verify';
    case '/redefinir-senha':
      return 'reset';
    default:
      return 'login';
  }
}

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const routeState = (location.state as AuthRouteState | null) ?? null;
  const mode = getModeFromPath(location.pathname);

  const [email, setEmail] = useState(routeState?.email ?? '');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [resetToken, setResetToken] = useState(routeState?.token ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState(routeState?.message ?? '');
  const [confirmation, setConfirmation] = useState(false);

  const isSignup = mode === 'signup';

  useEffect(() => {
    setError('');
    setConfirmation(false);
    if (routeState?.email) {
      setEmail(routeState.email);
    }
    if (routeState?.token) {
      setResetToken(routeState.token);
    }
    setMessage(routeState?.message ?? '');
  }, [location.pathname, routeState?.email, routeState?.token, routeState?.message]);

  async function submitAuth(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');

    try {
      if (isSignup) {
        await authService.register({
          name,
          nickname,
          email,
          password,
          password_confirmation: password,
        });
        clearAuthToken();
        setPassword('');
        setName('');
        setNickname('');
        setConfirmation(true);
        return;
      }

      await authService.login({ email, password });
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao autenticar.');
    } finally {
      setBusy(false);
    }
  }

  async function submitForgot(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');

    try {
      await authService.forgotPassword(email);
      navigate('/verificar-codigo', {
        state: {
          email,
          message: 'Código enviado! Digite o código recebido no seu e-mail.',
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao solicitar recuperação.');
    } finally {
      setBusy(false);
    }
  }

  async function submitVerify(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const response = await authService.verifyResetCode(email, resetToken.trim());
      navigate('/redefinir-senha', {
        state: {
          email,
          token: resetToken.trim(),
          message: response.message,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código inválido ou expirado.');
    } finally {
      setBusy(false);
    }
  }

  async function submitReset(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');

    try {
      await authService.resetPassword({
        email,
        token: resetToken,
        password: newPassword,
        password_confirmation: newPassword,
      });
      setResetToken('');
      setNewPassword('');
      navigate('/login', {
        state: {
          email,
          message: 'Senha redefinida com sucesso. Faça login com sua nova senha.',
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao redefinir senha.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen text-[#2c352d] flex items-center justify-center p-6 relative overflow-hidden selection:bg-[#4a6b51] selection:text-white">
      <div className="absolute inset-0 z-0 overflow-hidden bg-[#141b16]">
        <div
          className="absolute inset-0 bg-cover bg-center filter blur-xl opacity-60 scale-110"
          style={{ backgroundImage: `url('https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?q=80&w=2000&auto=format&fit=crop')` }}
        ></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <img
            src="https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?q=80&w=2000&auto=format&fit=crop"
            alt="Background Plant"
            className="w-full h-full object-cover filter brightness-[0.75] contrast-[1.05]"
          />
        </div>
      </div>

      <div className="absolute inset-0 bg-black/35 backdrop-blur-[1px] pointer-events-none z-0"></div>

      <Card className="w-full max-w-lg bg-[#fbf9f4]/95 backdrop-blur-md border-[#dfcfb9] text-[#2c352d] shadow-2xl relative z-10 p-8 md:p-10 rounded-xl">
        <CardHeader className="text-center space-y-4 pb-8">
          <div className="mx-auto w-16 h-16 rounded-xl bg-gradient-to-br from-[#4a6b51] to-[#c8963e] flex items-center justify-center border border-[#dfcfb9] shadow-lg mb-2">
            <Leaf className="w-8 h-8 text-[#fbf9f4]" />
          </div>
          <CardTitle className="text-3xl font-extrabold tracking-tight text-[#1c241e] flex items-center justify-center gap-2">
            Raiz<span className="text-[#9e734c]">Finance</span>
          </CardTitle>

          {confirmation ? (
            <div className="space-y-3 pt-3">
              <ShieldCheck className="mx-auto text-[#4a6b51] mb-2" size={42} />
              <h2 className="text-2xl font-bold text-[#1c241e]">Cadastro concluído!</h2>
              <CardDescription className="text-sm text-[#74695d]">
                Sua conta foi criada com sucesso. Volte para a tela de login para entrar.
              </CardDescription>
            </div>
          ) : (
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold text-[#1c241e]">
                {mode === 'signup'
                  ? 'Crie suas raízes.'
                  : mode === 'forgot' || mode === 'verify' || mode === 'reset'
                    ? 'Recuperar senha'
                    : '"Lá vem a força, lá vem a magia..."'}
              </h2>
              <CardDescription className="text-sm text-[#74695d]">
                {mode === 'signup'
                  ? 'Um novo começo para sua vida financeira.'
                  : mode === 'forgot'
                    ? 'Informe seu e-mail para receber o código de recuperação.'
                    : mode === 'verify'
                      ? 'Informe o código enviado para o seu e-mail.'
                      : mode === 'reset'
                        ? 'Código validado! Agora defina sua nova senha.'
                        : 'Entre na sua conta e cultive seu equilíbrio com alegria.'}
              </CardDescription>
            </div>
          )}
        </CardHeader>

        <CardContent className="space-y-6 pt-0">
          {confirmation ? (
            <div className="space-y-6">
              <Button
                className="w-full bg-[#4a6b51] hover:bg-[#3b5541] text-white font-bold py-4 h-12 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 text-base shadow-lg"
                onClick={() => { setConfirmation(false); navigate('/login', { state: { email } }); }}
              >
                Voltar para entrar <ArrowRight className="w-5 h-5" />
              </Button>
            </div>
          ) : mode === 'forgot' ? (
            <form className="space-y-5" onSubmit={submitForgot}>
              <div className="space-y-2">
                <span className="text-sm font-medium text-[#74695d]">E-mail</span>
                <Input
                  className="bg-[#f0ece1] border-[#dfcfb9] text-[#2c352d] placeholder-[#9e8f7e] h-12 text-base px-4 focus-visible:ring-[#4a6b51]"
                  type="email"
                  placeholder="voce@exemplo.com"
                  autoComplete="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  required
                />
              </div>

              {error && <p className="text-sm text-rose-600 font-medium text-center" role="alert">{error}</p>}
              {message && <p className="text-sm text-[#4a6b51] font-medium text-center">{message}</p>}

              <Button
                type="submit"
                className="w-full mt-4 bg-[#4a6b51] hover:bg-[#3b5541] text-white font-bold py-4 h-12 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 text-base shadow-lg"
                disabled={busy}
              >
                {busy ? 'Enviando…' : 'Enviar código'}
                <ArrowRight className="w-5 h-5" />
              </Button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="text-sm text-[#9e734c] font-semibold underline hover:text-[#4a6b51] transition cursor-pointer"
                >
                  Voltar para entrar
                </button>
              </div>
            </form>
          ) : mode === 'verify' ? (
            <form className="space-y-5" onSubmit={submitVerify}>
              <div className="space-y-2">
                <span className="text-sm font-medium text-[#74695d]">Código de recuperação</span>
                <Input
                  className="bg-[#f0ece1] border-[#dfcfb9] text-[#2c352d] placeholder-[#9e8f7e] h-12 text-base px-4 focus-visible:ring-[#4a6b51] text-center tracking-[0.25em] font-semibold"
                  type="text"
                  placeholder="Código / Token"
                  value={resetToken}
                  onChange={event => setResetToken(event.target.value)}
                  required
                />
              </div>

              {error && <p className="text-sm text-rose-600 font-medium text-center" role="alert">{error}</p>}
              {message && <p className="text-sm text-[#4a6b51] font-medium text-center">{message}</p>}

              <Button
                type="submit"
                className="w-full mt-4 bg-[#4a6b51] hover:bg-[#3b5541] text-white font-bold py-4 h-12 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 text-base shadow-lg"
                disabled={busy}
              >
                {busy ? 'Validando…' : 'Validar código'}
                <ArrowRight className="w-5 h-5" />
              </Button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/esqueci-senha', { state: { email } })}
                  className="text-sm text-[#9e734c] font-semibold underline hover:text-[#4a6b51] transition cursor-pointer"
                >
                  Reenviar código
                </button>
              </div>
            </form>
          ) : mode === 'reset' ? (
            <form className="space-y-5" onSubmit={submitReset}>
              <div className="space-y-2">
                <span className="text-sm font-medium text-[#74695d]">Código de recuperação</span>
                <Input
                  className="bg-[#f0ece1] border-[#dfcfb9] text-[#2c352d] placeholder-[#9e8f7e] h-12 text-base px-4 focus-visible:ring-[#4a6b51]"
                  type="text"
                  placeholder="Código / Token"
                  value={resetToken}
                  onChange={event => setResetToken(event.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <span className="text-sm font-medium text-[#74695d]">Nova senha</span>
                <Input
                  className="bg-[#f0ece1] border-[#dfcfb9] text-[#2c352d] placeholder-[#9e8f7e] h-12 text-base px-4 focus-visible:ring-[#4a6b51]"
                  type="password"
                  placeholder="Nova senha"
                  minLength={8}
                  value={newPassword}
                  onChange={event => setNewPassword(event.target.value)}
                  required
                />
              </div>

              {error && <p className="text-sm text-rose-600 font-medium text-center" role="alert">{error}</p>}
              {message && <p className="text-sm text-[#4a6b51] font-medium text-center">{message}</p>}

              <Button
                type="submit"
                className="w-full mt-4 bg-[#4a6b51] hover:bg-[#3b5541] text-white font-bold py-4 h-12 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 text-base shadow-lg"
                disabled={busy}
              >
                {busy ? 'Salvando…' : 'Redefinir senha'}
                <ArrowRight className="w-5 h-5" />
              </Button>
            </form>
          ) : (
            <>
              <form className="space-y-5" onSubmit={submitAuth}>
                {isSignup && (
                  <>
                    <div className="space-y-2">
                      <span className="text-sm font-medium text-[#74695d]">Seu nome</span>
                      <Input
                        className="bg-[#f0ece1] border-[#dfcfb9] text-[#2c352d] placeholder-[#9e8f7e] h-12 text-base px-4 focus-visible:ring-[#4a6b51]"
                        placeholder="Como podemos chamar você?"
                        autoComplete="name"
                        value={name}
                        onChange={event => setName(event.target.value)}
                        required
                        maxLength={80}
                      />
                    </div>

                    <div className="space-y-2">
                      <span className="text-sm font-medium text-[#74695d]">Apelido</span>
                      <Input
                        className="bg-[#f0ece1] border-[#dfcfb9] text-[#2c352d] placeholder-[#9e8f7e] h-12 text-base px-4 focus-visible:ring-[#4a6b51]"
                        placeholder="Seu apelido (nickname)"
                        autoComplete="nickname"
                        value={nickname}
                        onChange={event => setNickname(event.target.value)}
                        required
                        maxLength={80}
                      />
                    </div>
                  </>
                )}

                <div className="space-y-2">
                  <span className="text-sm font-medium text-[#74695d]">E-mail</span>
                  <Input
                    className="bg-[#f0ece1] border-[#dfcfb9] text-[#2c352d] placeholder-[#9e8f7e] h-12 text-base px-4 focus-visible:ring-[#4a6b51]"
                    type="email"
                    placeholder="voce@exemplo.com"
                    autoComplete="email"
                    value={email}
                    onChange={event => setEmail(event.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <span className="text-sm font-medium text-[#74695d]">Senha</span>
                  <Input
                    className="box-border bg-[#f0ece1] border-[#dfcfb9] text-[#2c352d] placeholder-[#9e8f7e] h-12 text-base px-4 focus-visible:ring-[#4a6b51]"
                    type="password"
                    placeholder={isSignup ? 'Pelo menos 8 caracteres' : 'Sua senha'}
                    minLength={isSignup ? 8 : 1}
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    required
                  />
                </div>

                {error && <p className="text-sm text-rose-600 font-medium text-center" role="alert">{error}</p>}
                {message && <p className="text-sm text-[#4a6b51] font-medium text-center">{message}</p>}

                <Button
                  type="submit"
                  className="w-full mt-4 bg-[#4a6b51] hover:bg-[#3b5541] text-white font-bold py-4 h-12 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 text-base shadow-lg"
                  disabled={busy}
                >
                  {busy ? 'Aguarde…' : isSignup ? 'Criar minha conta' : 'Entrar na minha conta'}
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </form>

              {!isSignup && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => navigate('/esqueci-senha', { state: { email } })}
                    className="text-sm text-[#74695d] underline hover:text-[#4a6b51] transition cursor-pointer"
                  >
                    Esqueci minha senha
                  </button>
                </div>
              )}

              <div className="text-center pt-4 border-t border-[#dfcfb9] text-sm text-[#74695d] flex items-center justify-center gap-2">
                <span>{isSignup ? 'Já tem uma conta?' : 'Ainda não tem uma conta?'}</span>
                <button
                  type="button"
                  className="text-[#9e734c] font-semibold underline hover:text-[#4a6b51] transition cursor-pointer"
                  onClick={() => navigate(isSignup ? '/login' : '/cadastro')}
                >
                  {isSignup ? 'Entrar' : 'Criar conta'}
                </button>
              </div>
            </>
          )}

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="text-sm text-[#74695d] hover:text-[#4a6b51] transition cursor-pointer inline-flex items-center gap-1.5 font-medium"
            >
              <ArrowLeft size={15} className="mr-1" /> Pular para o Dashboard (Demonstração)
            </button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
