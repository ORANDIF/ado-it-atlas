VSS.init({explicitNotifyLoaded:true,usePlatformStyles:false,applyTheme:false});
VSS.ready(function(){boot().then(function(){VSS.notifyLoadSucceeded()}).catch(function(e){VSS.notifyLoadFailed(e)})});
