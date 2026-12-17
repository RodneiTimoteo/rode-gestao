export type DemoVerificationState =
  | "pending"
  | "verified"
  | "expired"
  | "timeout"
  | "error";

type DemoVerificationPresentation = {
  kind: "pending" | "success" | "error";
  message: string;
  retryable: boolean;
};

export function getDemoVerificationPresentation(
  state: DemoVerificationState,
): DemoVerificationPresentation {
  switch (state) {
    case "verified":
      return {
        kind: "success",
        message: "Verificação de segurança concluída.",
        retryable: false,
      };
    case "expired":
      return {
        kind: "error",
        message: "A verificação de segurança expirou. Tente novamente para continuar.",
        retryable: true,
      };
    case "timeout":
      return {
        kind: "error",
        message: "A verificação de segurança atingiu o tempo limite.",
        retryable: true,
      };
    case "error":
      return {
        kind: "error",
        message: "Não foi possível concluir a verificação de segurança.",
        retryable: true,
      };
    case "pending":
      return {
        kind: "pending",
        message: "Verificação de segurança em andamento...",
        retryable: false,
      };
  }
}

export function isDemoAccessButtonDisabled(
  verificationState: DemoVerificationState,
  requestPending: boolean,
) {
  return requestPending || verificationState !== "verified";
}
