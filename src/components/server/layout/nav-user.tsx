import { auth, signOut, signIn } from "@/auth";
import { getTranslations } from "@/lib/i18n";
import { NavUserDropdown } from "@/components/client/layout/nav-user-dropdown";
import { NavUserLogin } from "@/components/client/layout/nav-user-login";

async function signOutAction() {
  "use server";
  await signOut();
}

export async function NavUser() {
  const [session, t] = await Promise.all([auth(), getTranslations("sidebar")]);

  if (!session?.user) {
    return (
      <NavUserLogin
        labels={{
          user: t("user"),
          loginWith: t("loginWith"),
        }}
        signIn={async () => {
          "use server";
          await signIn("discord");
        }}
      />
    );
  }

  return (
    <NavUserDropdown
      user={session.user}
      labels={{
        user: t("user"),
        myAccount: t("myAccount"),
        help: t("help"),
        disconnect: t("disconnect"),
      }}
      signOut={signOutAction}
    />
  );
}
