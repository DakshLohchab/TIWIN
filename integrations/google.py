from __future__ import annotations

import os.path
import pickle
from google.auth.transport.requests import Request
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build

SCOPES = ['https://www.googleapis.com/auth/gmail.readonly', 'https://www.googleapis.com/auth/gmail.send']

class GmailIntegration:
    def __init__(self, credentials_path: str = 'credentials.json', token_path: str = 'token.pickle'):
        self.credentials_path = credentials_path
        self.token_path = token_path
        self.creds = None
        self._load_creds()

    def _load_creds(self):
        if os.path.exists(self.token_path):
            with open(self.token_path, 'rb') as token:
                self.creds = pickle.load(token)
        
        if not self.creds or not self.creds.valid:
            if self.creds and self.creds.expired and self.creds.refresh_token:
                self.creds.refresh(Request())
            else:
                if os.path.exists(self.credentials_path):
                    flow = InstalledAppFlow.from_client_secrets_file(self.credentials_path, SCOPES)
                    self.creds = flow.run_local_server(port=0)
            
            if self.creds:
                with open(self.token_path, 'wb') as token:
                    pickle.dump(self.creds, token)

    def get_service(self):
        if not self.creds:
            return None
        return build('gmail', 'v1', credentials=self.creds)

    def list_messages(self, max_results=10):
        service = self.get_service()
        if not service:
            return "Gmail not connected or credentials missing."
        results = service.users().messages().list(userId='me', maxResults=max_results).execute()
        return results.get('messages', [])
