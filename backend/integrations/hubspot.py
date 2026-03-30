import json
import secrets
import base64
from fastapi import Request, HTTPException
from fastapi.responses import HTMLResponse
import httpx
import asyncio
import requests
import os

from integrations.integration_item import IntegrationItem
from redis_client import add_key_value_redis, get_value_redis, delete_key_redis

CLIENT_ID = os.getenv('HUBSPOT_CLIENT_ID')
CLIENT_SECRET = os.getenv('HUBSPOT_CLIENT_SECRET')
REDIRECT_URI = 'http://localhost:8000/integrations/hubspot/oauth2callback'

SCOPES = 'crm.objects.contacts.read crm.objects.companies.read crm.objects.deals.read'

authorization_url = (
    f'https://app.hubspot.com/oauth/authorize'
    f'?client_id={CLIENT_ID}'
    f'&redirect_uri={REDIRECT_URI}'
    f'&scope={SCOPES.replace(" ", "%20")}'
)


async def authorize_hubspot(user_id, org_id):
    # Create a state object with a random token + user/org info
    state_data = {
        'state': secrets.token_urlsafe(32),
        'user_id': user_id,
        'org_id': org_id
    }
    encoded_state = base64.urlsafe_b64encode(
        json.dumps(state_data).encode('utf-8')
    ).decode('utf-8')

    # Store in Redis for 10 minutes so we can verify on callback
    await add_key_value_redis(
        f'hubspot_state:{org_id}:{user_id}',
        json.dumps(state_data),
        expire=600
    )

    return f'{authorization_url}&state={encoded_state}'


async def oauth2callback_hubspot(request: Request):
    # Handle any error returned by HubSpot
    if request.query_params.get('error'):
        raise HTTPException(
            status_code=400,
            detail=request.query_params.get('error_description', 'OAuth error')
        )

    code = request.query_params.get('code')
    encoded_state = request.query_params.get('state')

    # Decode and parse the state
    state_data = json.loads(
        base64.urlsafe_b64decode(encoded_state).decode('utf-8')
    )
    original_state = state_data.get('state')
    user_id = state_data.get('user_id')
    org_id = state_data.get('org_id')

    # Retrieve the saved state from Redis and verify it matches
    saved_state = await get_value_redis(f'hubspot_state:{org_id}:{user_id}')
    if not saved_state or original_state != json.loads(saved_state).get('state'):
        raise HTTPException(status_code=400, detail='State does not match.')

    # Exchange the code for an access token
    async with httpx.AsyncClient() as client:
        response, _ = await asyncio.gather(
            client.post(
                'https://api.hubapi.com/oauth/v1/token',
                data={
                    'grant_type': 'authorization_code',
                    'client_id': CLIENT_ID,
                    'client_secret': CLIENT_SECRET,
                    'redirect_uri': REDIRECT_URI,
                    'code': code,
                },
                headers={
                    'Content-Type': 'application/x-www-form-urlencoded',
                }
            ),
            delete_key_redis(f'hubspot_state:{org_id}:{user_id}'),
        )

    # Save credentials to Redis
    await add_key_value_redis(
        f'hubspot_credentials:{org_id}:{user_id}',
        json.dumps(response.json()),
        expire=600
    )

    # Close the OAuth popup window
    close_window_script = """
    <html>
        <script>
            window.close();
        </script>
    </html>
    """
    return HTMLResponse(content=close_window_script)


async def get_hubspot_credentials(user_id, org_id):
    credentials = await get_value_redis(f'hubspot_credentials:{org_id}:{user_id}')
    if not credentials:
        raise HTTPException(status_code=400, detail='No credentials found.')
    credentials = json.loads(credentials)
    await delete_key_redis(f'hubspot_credentials:{org_id}:{user_id}')
    return credentials


def create_integration_item_metadata_object(
    response_json: dict,
    item_type: str,
    parent_id: str = None,
    parent_name: str = None,
) -> IntegrationItem:
    """Map a HubSpot CRM object to an IntegrationItem."""
    properties = response_json.get('properties', {})

    # Pick the best available display name depending on object type
    name = (
        properties.get('firstname', '') + ' ' + properties.get('lastname', '')
    ).strip() or \
        properties.get('name') or \
        properties.get('dealname') or \
        properties.get('domain') or \
        response_json.get('id', 'Unknown')

    return IntegrationItem(
        id=f"{response_json.get('id')}_{item_type}",
        type=item_type,
        name=name,
        creation_time=properties.get('createdate'),
        last_modified_time=properties.get('hs_lastmodifieddate'),
        parent_id=parent_id,
        parent_path_or_name=parent_name,
        url=f"https://app.hubspot.com/contacts/{properties.get('hs_object_id', response_json.get('id'))}",
    )


def _fetch_all_items(access_token: str, url: str, item_type: str) -> list[IntegrationItem]:
    """Paginate through a HubSpot CRM endpoint and return IntegrationItems."""
    items = []
    params = {'limit': 100}
    headers = {
        'Authorization': f'Bearer {access_token}',
        'Content-Type': 'application/json',
    }

    while url:
        response = requests.get(url, headers=headers, params=params)
        if response.status_code != 200:
            break

        data = response.json()
        for result in data.get('results', []):
            items.append(
                create_integration_item_metadata_object(result, item_type)
            )

        # HubSpot uses a 'paging' cursor for next page
        paging = data.get('paging', {})
        next_after = paging.get('next', {}).get('after')
        if next_after:
            params['after'] = next_after
        else:
            break

    return items


async def get_items_hubspot(credentials) -> list[IntegrationItem]:
    """Fetch Contacts, Companies, and Deals from HubSpot and return as IntegrationItems."""
    credentials = json.loads(credentials)
    access_token = credentials.get('access_token')

    endpoints = {
        'Contact': 'https://api.hubapi.com/crm/v3/objects/contacts',
        'Company': 'https://api.hubapi.com/crm/v3/objects/companies',
        'Deal':    'https://api.hubapi.com/crm/v3/objects/deals',
    }

    all_items: list[IntegrationItem] = []
    for item_type, url in endpoints.items():
        items = _fetch_all_items(access_token, url, item_type)
        all_items.extend(items)

    print(f'HubSpot IntegrationItems ({len(all_items)} total):')
    for item in all_items:
        print(f'  [{item.type}] {item.name} (id={item.id})')

    return all_items