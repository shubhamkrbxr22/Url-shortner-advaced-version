async function shortenURL(){

    if (window.location.protocol === 'file:') {
        alert('Please open this page via http://localhost:8080/ not by double-clicking the file.');
        return;
    }

    let url = document.getElementById("urlInput").value;

    if(!url){
        alert("Enter a URL");
        return;
    }

    try{
        let response = await fetch(
            `/shorten?url=${encodeURIComponent(url)}`
        );
        let data = await response.json();
        if (!response.ok) {
            alert(data.error || "Unknown error");
            return;
        }
        document.getElementById("shortUrl").innerText = data.short_url;
        document.getElementById("resultBox").classList.remove("hidden");
    }
    catch(err){
        console.error(err);
        alert("Request failed");
    }

}

function copyURL(){

    let text = document.getElementById("shortUrl").innerText;

    navigator.clipboard.writeText(text);

    alert("Copied to clipboard!");

}