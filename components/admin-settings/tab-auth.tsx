"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { SwitchField, type TabProps } from "./shared"

export function AuthTab({ draft, patch }: TabProps) {
  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Sign-in methods</CardTitle>
          <CardDescription>
            Email &amp; password is always available. Social sign-in can be toggled here.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <SwitchField
            label="Google sign-in"
            description="Show the “Continue with Google” button on the login and signup pages."
            checked={draft.auth.googleEnabled}
            onCheckedChange={(v) => patch({ auth: { googleEnabled: v } })}
          />
        </CardContent>
      </Card>

      {draft.auth.googleEnabled && (
        <Alert>
          <AlertTitle>Google OAuth must also be enabled in Appwrite</AlertTitle>
          <AlertDescription>
            <ol className="list-decimal space-y-1 pl-4 text-sm">
              <li>Create OAuth credentials in Google Cloud Console (OAuth client ID, type “Web application”).</li>
              <li>In the Appwrite Console open Auth → Settings → OAuth2 Providers → Google and paste the Client ID + Secret.</li>
              <li>Add the redirect URI shown by Appwrite to the Google OAuth client.</li>
            </ol>
            <p className="mt-2 text-xs">
              If the provider is disabled in Appwrite, the button will show an error when clicked —
              this toggle only controls its visibility in the app.
            </p>
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
