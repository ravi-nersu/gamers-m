"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save, Settings as SettingsIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateSettingsAction, updateFamilyNameAction } from "@/server/actions/settings.actions";

interface SettingsData {
  family: {
    id: string;
    name: string;
  };
  settings: {
    approvalThreshold: string;
    majorPurchaseThreshold: string;
    currency: string;
    timezone: string;
    notificationsEnabled: boolean;
    emailNotifications: boolean;
    dailyReconciliation: boolean;
  };
}

export function SettingsClient({ family, settings }: SettingsData) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [familyName, setFamilyName] = useState(family.name);

  function handleSettingsSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await updateSettingsAction(formData);
      if (result.success) {
        toast.success("Settings updated");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleFamilyNameSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData();
    formData.set("familyName", familyName);

    startTransition(async () => {
      const result = await updateFamilyNameAction(formData);
      if (result.success) {
        toast.success("Family name updated");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage family and system settings
        </p>
      </div>

      {/* Family Name */}
      <form onSubmit={handleFamilyNameSubmit}>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Family Information</CardTitle>
            <CardDescription>Update your family&apos;s display name</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 max-w-sm">
              <Label htmlFor="familyName">Family Name</Label>
              <Input
                id="familyName"
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                required
                minLength={2}
              />
            </div>
            <Button type="submit" size="sm" disabled={isPending}>
              <Save className="h-4 w-4" /> Save Name
            </Button>
          </CardContent>
        </Card>
      </form>

      {/* Settings Form */}
      <form onSubmit={handleSettingsSubmit}>
        <div className="grid gap-4 md:grid-cols-2">
          {/* Approval Thresholds */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Approval Thresholds</CardTitle>
              <CardDescription>
                Control when expenses require admin approval
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="approvalThreshold">
                  Approval Required Above (₹)
                </Label>
                <Input
                  id="approvalThreshold"
                  name="approvalThreshold"
                  type="number"
                  step="100"
                  min="0"
                  defaultValue={settings.approvalThreshold}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Expenses above this amount need admin approval
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="majorPurchaseThreshold">
                  Major Purchase Threshold (₹)
                </Label>
                <Input
                  id="majorPurchaseThreshold"
                  name="majorPurchaseThreshold"
                  type="number"
                  step="100"
                  min="0"
                  defaultValue={settings.majorPurchaseThreshold}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Purchases above this require written justification
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Regional */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Regional Settings</CardTitle>
              <CardDescription>Currency and timezone preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currency">Currency Code</Label>
                <Input
                  id="currency"
                  name="currency"
                  defaultValue={settings.currency}
                  required
                  maxLength={3}
                  minLength={3}
                  placeholder="INR"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <select
                  id="timezone"
                  name="timezone"
                  defaultValue={settings.timezone}
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                  <option value="Europe/London">Europe/London (GMT)</option>
                  <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                  <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                </select>
              </div>
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Notifications</CardTitle>
              <CardDescription>Control notification preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ToggleField
                id="notificationsEnabled"
                label="In-App Notifications"
                description="Show notifications in the dashboard"
                defaultChecked={settings.notificationsEnabled}
              />
              <ToggleField
                id="emailNotifications"
                label="Email Notifications"
                description="Send email alerts for approvals"
                defaultChecked={settings.emailNotifications}
              />
              <ToggleField
                id="dailyReconciliation"
                label="Daily Reconciliation"
                description="Enable daily expense reconciliation flow"
                defaultChecked={settings.dailyReconciliation}
              />
            </CardContent>
          </Card>

          {/* Integrations */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Integrations</CardTitle>
              <CardDescription>External service connections</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-medium">WhatsApp Alerts</p>
                  <p className="text-xs text-muted-foreground">Send alerts via WhatsApp</p>
                </div>
                <span className="text-xs text-muted-foreground italic bg-muted px-2 py-1 rounded">Coming soon</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-medium">Push Notifications</p>
                  <p className="text-xs text-muted-foreground">Browser push notifications</p>
                </div>
                <span className="text-xs text-muted-foreground italic bg-muted px-2 py-1 rounded">Coming soon</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-medium">CSV Export</p>
                  <p className="text-xs text-muted-foreground">Export transactions to CSV</p>
                </div>
                <span className="text-xs text-muted-foreground italic bg-muted px-2 py-1 rounded">Coming soon</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 flex justify-end">
          <Button type="submit" disabled={isPending} className="gap-2">
            {isPending ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Saving...
              </>
            ) : (
              <>
                <SettingsIcon className="h-4 w-4" /> Save All Settings
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

function ToggleField({
  id,
  label,
  description,
  defaultChecked,
}: {
  id: string;
  label: string;
  description: string;
  defaultChecked: boolean;
}) {
  const [checked, setChecked] = useState(defaultChecked);

  return (
    <div className="flex items-center justify-between py-1">
      <div>
        <label htmlFor={id} className="text-sm font-medium cursor-pointer">
          {label}
        </label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => setChecked(!checked)}
        className={`
          relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full
          border-2 border-transparent transition-colors
          ${checked ? "bg-primary" : "bg-input"}
        `}
      >
        <span
          className={`
            pointer-events-none block h-5 w-5 rounded-full bg-background shadow-lg transition-transform
            ${checked ? "translate-x-5" : "translate-x-0"}
          `}
        />
      </button>
      <input type="hidden" name={id} value={checked ? "true" : "false"} />
    </div>
  );
}
