import { Layout } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useTranslation, type Language } from "@/lib/i18n";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const { user, language } = useAuth();
  const t = useTranslation(language);
  const { toast } = useToast();

  const langMutation = useMutation({
    mutationFn: async (newLang: Language) => {
      if (!user) return;
      const res = await apiRequest("PUT", `/api/users/${user.id}`, { language: newLang });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({ title: t("settings.saved") });
    },
  });

  return (
    <Layout>
      <PageHeader title={t("settings.title")} />
      <div className="max-w-md space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("settings.language")}</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Button
              variant={language === "es" ? "default" : "outline"}
              onClick={() => langMutation.mutate("es")}
              disabled={langMutation.isPending}
              data-testid="button-lang-es"
            >
              {t("settings.spanish")}
            </Button>
            <Button
              variant={language === "zh" ? "default" : "outline"}
              onClick={() => langMutation.mutate("zh")}
              disabled={langMutation.isPending}
              data-testid="button-lang-zh"
            >
              {t("settings.chinese")}
            </Button>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
