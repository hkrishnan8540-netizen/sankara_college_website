import config from '@payload-config'
import '@payloadcms/next/css'
import type { ServerFunctionClient } from 'payload'
import { handleServerFunctions, RootLayout } from '@payloadcms/next/layouts'
import Script from 'next/script'
import React, { Suspense } from 'react'

import { GlobalAdminLoader } from '@/components/admin/GlobalAdminLoader'
import { importMap } from './admin/importMap.js'
import './custom.scss'

type Args = {
  children: React.ReactNode
}

const EXTENSION_CLEANUP_SCRIPT = `(function(){try{var strip=function(root){if(!root||!root.querySelectorAll)return;var list=root.querySelectorAll('[fdprocessedid]');for(var i=0;i<list.length;i++)list[i].removeAttribute('fdprocessedid');};strip(document);if(typeof MutationObserver!=='undefined'&&document.documentElement){var obs=new MutationObserver(function(muts){for(var i=0;i<muts.length;i++){var m=muts[i];if(m.type==='attributes'&&m.attributeName==='fdprocessedid'){if(m.target&&m.target.hasAttribute&&m.target.hasAttribute('fdprocessedid'))m.target.removeAttribute('fdprocessedid');}else if(m.addedNodes){for(var j=0;j<m.addedNodes.length;j++){var n=m.addedNodes[j];if(n&&n.nodeType===1){if(n.hasAttribute&&n.hasAttribute('fdprocessedid'))n.removeAttribute('fdprocessedid');strip(n);}}}}});obs.observe(document.documentElement,{attributes:true,attributeFilter:['fdprocessedid'],childList:true,subtree:true});window.setTimeout(function(){obs.disconnect();},12000);}}catch(e){}})();`

const serverFunction: ServerFunctionClient = async function (args) {
  'use server'
  return handleServerFunctions({
    ...args,
    config,
    importMap,
  })
}

const Layout = ({ children }: Args) => (
  <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>
    <Script
      id="clean-extension-attrs"
      strategy="beforeInteractive"
      dangerouslySetInnerHTML={{ __html: EXTENSION_CLEANUP_SCRIPT }}
    />
    <Suspense fallback={null}>
      <GlobalAdminLoader />
    </Suspense>
    {children}
  </RootLayout>
)

export default Layout
