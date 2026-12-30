import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Bot, Calendar, Globe, KeyRound, Lock, Mail, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  getAccountCreatedAt,
  getCurrentUserInfo,
  getEmail,
  getFullName,
  getUserTimezone,
  isClientActive,
  persistAccountCreatedAt,
  setFullName,
  setUserTimezone,
} from "../lib/supabase";
import { fetchAccountProfile, updateMyTimezone, updateProfileName } from "../services/api/account";
import { timezoneOptionsWithDetected } from "../lib/timezones";
import { ApiTokensCard } from "../components/ApiTokensCard";
import { McpKeysCard } from "../components/McpKeysCard";
import { CreditsCard } from "../components/CreditsCard";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Skeleton } from "../components/ui/skeleton";

function formatAccountDate(dateString: string | null): string {
  if (!dateString) return "—";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

type ConfigTab = "cuenta" | "tokens" | "agentes";

export function Configuracion() {
  const [activeTab, setActiveTab] = useState<ConfigTab>("cuenta");
  const { user, changePassword } = useAuth();
  const sessionEmail = getEmail() || user?.email || "";
  const initialName = getFullName() || getCurrentUserInfo().name || "";
  const usesEmailAuth =
    user?.identities?.some((identity) => identity.provider === "email") ?? true;

  const [fullName, setFullNameInput] = useState(initialName);
  const [savedName, setSavedName] = useState(initialName);
  const [activeSince, setActiveSince] = useState<string | null>(
    getAccountCreatedAt(),
  );
  const [saving, setSaving] = useState(false);
  const [loadingAccount, setLoadingAccount] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  const [timezone, setTimezoneInput] = useState(getUserTimezone());
  const [savedTimezone, setSavedTimezone] = useState(getUserTimezone());
  const [savingTimezone, setSavingTimezone] = useState(false);
  const timezoneOptions = timezoneOptionsWithDetected();

  const accountActive = isClientActive();
  const hasChanges = fullName.trim() !== savedName.trim();
  const hasTimezoneChanges = timezone !== savedTimezone;
  const canSubmitPasswordChange =
    currentPassword.length > 0 &&
    newPassword.length >= 8 &&
    confirmPassword.length > 0;

  useEffect(() => {
    if (!sessionEmail) return;

    let cancelled = false;

    const refreshAccountData = async () => {
      setLoadingAccount(true);
      try {
        const profile = await fetchAccountProfile(sessionEmail);
        if (cancelled) return;

        const refreshedCreatedAt = persistAccountCreatedAt({
          fullName: profile.fullName,
          created_at: profile.createdAt,
        });

        if (profile.fullName) {
          setFullNameInput(profile.fullName);
          setSavedName(profile.fullName);
        }

        if (refreshedCreatedAt) {
          setActiveSince(refreshedCreatedAt);
          return;
        }

        const cachedCreatedAt = getAccountCreatedAt();
        if (cachedCreatedAt) {
          setActiveSince(cachedCreatedAt);
        }
      } catch {
        if (cancelled) return;
        const cachedCreatedAt = getAccountCreatedAt();
        if (cachedCreatedAt) {
          setActiveSince(cachedCreatedAt);
        }
      } finally {
        if (!cancelled) {
          setLoadingAccount(false);
        }
      }
    };

    void refreshAccountData();

    return () => {
      cancelled = true;
    };
  }, [sessionEmail]);

  const handleSave = async () => {
    const trimmedName = fullName.trim();

    if (!trimmedName) {
      toast.error("El nombre no puede estar vacío");
      return;
    }

    if (!sessionEmail) {
      toast.error("No se pudo identificar tu cuenta");
      return;
    }

    setSaving(true);
    try {
      const result = await updateProfileName(sessionEmail, trimmedName);
      const updatedName = result.data?.fullName || trimmedName;

      setFullName(updatedName);
      setFullNameInput(updatedName);
      setSavedName(updatedName);

      if (result.data?.created_at) {
        setActiveSince(result.data.created_at);
      }

      toast.success("Nombre actualizado correctamente");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo guardar el nombre",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTimezone = async () => {
    setSavingTimezone(true);
    try {
      const result = await updateMyTimezone(timezone);
      const updatedTimezone = result.data?.timezone || timezone;

      setUserTimezone(updatedTimezone);
      setTimezoneInput(updatedTimezone);
      setSavedTimezone(updatedTimezone);

      toast.success("Zona horaria actualizada. Los datos que veas de ahora en más usarán esta zona.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo guardar la zona horaria",
      );
    } finally {
      setSavingTimezone(false);
    }
  };

  const handlePasswordChange = async () => {
    if (newPassword.length < 8) {
      toast.error("La nueva contraseña debe tener al menos 8 caracteres");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Las contraseñas nuevas no coinciden");
      return;
    }

    if (newPassword === currentPassword) {
      toast.error("La nueva contraseña debe ser distinta a la actual");
      return;
    }

    setChangingPassword(true);
    try {
      const { error } = await changePassword(currentPassword, newPassword);
      if (error) {
        toast.error(error.message);
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Contraseña actualizada correctamente");
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800 mb-2">
        Configuración
      </h1>
      <p className="text-slate-600 mb-6">
        {activeTab === "cuenta"
          ? "Gestiona los datos básicos de tu cuenta."
          : activeTab === "tokens"
            ? "Genera tokens para leer tus datos desde otro sistema."
            : "Conectá un agente de IA, como Claude, para que trabaje con tu cuenta."}
      </p>

      {/* Pestañas */}
      <div className="flex border-b border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab("cuenta")}
          className={`flex items-center gap-2 px-6 py-3 font-medium transition-colors ${
            activeTab === "cuenta"
              ? "text-blue-600 border-b-2 border-blue-600"
              : "text-slate-600 hover:text-slate-800"
          }`}
        >
          <User className="w-5 h-5" />
          Mi cuenta
        </button>
        <button
          onClick={() => setActiveTab("tokens")}
          className={`flex items-center gap-2 px-6 py-3 font-medium transition-colors ${
            activeTab === "tokens"
              ? "text-blue-600 border-b-2 border-blue-600"
              : "text-slate-600 hover:text-slate-800"
          }`}
        >
          <KeyRound className="w-5 h-5" />
          Tokens de API
        </button>
        <button
          onClick={() => setActiveTab("agentes")}
          className={`flex items-center gap-2 px-6 py-3 font-medium transition-colors ${
            activeTab === "agentes"
              ? "text-blue-600 border-b-2 border-blue-600"
              : "text-slate-600 hover:text-slate-800"
          }`}
        >
          <Bot className="w-5 h-5" />
          Agentes de IA
        </button>
      </div>

      {activeTab === "cuenta" && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Solo aparece para clientes con créditos prepago */}
      <CreditsCard />
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">Tu cuenta</h2>
          <p className="text-sm text-slate-500 mt-1">
            Información vinculada a tu acceso al dashboard.
          </p>
        </div>

        <div className="px-6 py-6 space-y-6">
          <div className="space-y-2">
            <label
              htmlFor="account-name"
              className="flex items-center gap-2 text-sm font-medium text-slate-700"
            >
              <User className="w-4 h-4 text-slate-400" />
              Nombre
            </label>
            <Input
              id="account-name"
              value={fullName}
              onChange={(e) => setFullNameInput(e.target.value)}
              maxLength={120}
              placeholder="Tu nombre"
              className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-blue-500"
            />
            <p className="text-xs text-slate-500">
              Se muestra en el menú lateral y en la interfaz del dashboard.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="account-email"
              className="flex items-center gap-2 text-sm font-medium text-slate-700"
            >
              <Mail className="w-4 h-4 text-slate-400" />
              Correo electrónico
            </label>
            <Input
              id="account-email"
              value={sessionEmail}
              readOnly
              disabled
              className="bg-slate-50 border-slate-200 text-slate-600 cursor-not-allowed"
            />
            <p className="text-xs text-slate-500">
              Para cambiar tu correo electrónico, contacta con un administrador.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="account-timezone"
              className="flex items-center gap-2 text-sm font-medium text-slate-700"
            >
              <Globe className="w-4 h-4 text-slate-400" />
              Zona horaria
            </label>
            <div className="flex gap-2">
              <select
                id="account-timezone"
                value={timezone}
                onChange={(e) => setTimezoneInput(e.target.value)}
                className="flex-1 h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                {timezoneOptions.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
              <Button
                onClick={() => void handleSaveTimezone()}
                disabled={!hasTimezoneChanges || savingTimezone}
                className="bg-blue-600 hover:bg-blue-700 text-white shrink-0"
              >
                {savingTimezone ? "Guardando..." : "Guardar"}
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              Define en qué huso horario ves las fechas del dashboard.
            </p>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
            <div className="flex items-start gap-3">
              <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-700">
                  Activa desde
                </p>
                {loadingAccount && !activeSince ? (
                  <Skeleton className="h-4 w-32 mt-1" />
                ) : (
                  <p className="text-sm text-slate-900 mt-0.5">
                    {formatAccountDate(activeSince)}
                  </p>
                )}
                <p className="text-xs text-slate-500 mt-1">
                  Estado actual:{" "}
                  <span
                    className={
                      accountActive
                        ? "text-green-700 font-medium"
                        : "text-amber-700 font-medium"
                    }
                  >
                    {accountActive ? "Activa" : "Inactiva o vencida"}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
          <Button
            onClick={() => void handleSave()}
            disabled={!hasChanges || saving}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {saving ? "Guardando..." : "Guardar cambios"}
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">Seguridad</h2>
          <p className="text-sm text-slate-500 mt-1">
            Actualiza la contraseña de acceso al dashboard.
          </p>
        </div>

        {usesEmailAuth ? (
          <>
            <div className="px-6 py-6 space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="current-password"
                  className="flex items-center gap-2 text-sm font-medium text-slate-700"
                >
                  <Lock className="w-4 h-4 text-slate-400" />
                  Contraseña actual
                </label>
                <Input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-blue-500"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="new-password"
                  className="text-sm font-medium text-slate-700"
                >
                  Nueva contraseña
                </label>
                <Input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-blue-500"
                />
                <p className="text-xs text-slate-500">Mínimo 8 caracteres.</p>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="confirm-password"
                  className="text-sm font-medium text-slate-700"
                >
                  Confirmar nueva contraseña
                </label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-blue-500"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <Button
                onClick={() => void handlePasswordChange()}
                disabled={!canSubmitPasswordChange || changingPassword}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {changingPassword ? "Actualizando..." : "Cambiar contraseña"}
              </Button>
            </div>
          </>
        ) : (
          <div className="px-6 py-6">
            <p className="text-sm text-slate-600">
              Tu cuenta usa inicio de sesión externo. Para cambiar la contraseña,
              contacta con un administrador.
            </p>
          </div>
        )}
      </div>
      </div>
      )}

      {activeTab === "tokens" && <ApiTokensCard />}
      {activeTab === "agentes" && <McpKeysCard />}
    </div>
  );
}
