const MAX_HISTORY=50;
const TOOLS={
    DRAW:'draw',
    ERASE:'erase',
    STAMP:'stamp'
};
const STAMPS={
    Star:'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z',
    Heart:'M12 21s-8-5.4-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.6-8 11-8 11z',
    Circle:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    Triangle:'M12 3l10 18H2z',
    Square:'M4 4h16v16H4z',
    Cloud:'M7 18a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 9.5 4.3 4.3 0 0 1 17.5 18z'
};
const canvas=document.getElementById('canvas');
const ctx=canvas.getContext('2d', {willReadFrequently:true});
const colorInput=document.getElementById('color');
const sizeInput=document.getElementById('size');
const sizeValue=document.getElementById('size-value');
const buttons={
    [TOOLS.DRAW]:document.getElementById('btn-draw'),
    [TOOLS.ERASE]:document.getElementById('btn-erase'),
    [TOOLS.STAMP]:document.getElementById('btn-stamp')
};
const undoButton=document.getElementById('btn-undo');
const cleanButton=document.getElementById('btn-clean');
const stampGroup=document.getElementById('stamp-group');
const stampSelect=document.getElementById('stamp-select');


const settings={
    tool:TOOLS.DRAW,
    color: colorInput.value,
    size:Number(sizeInput.value),
    stamp:'Star'
};
const  history=[];
const prevPoint={x:null, y:null};
function getCanvasPoint(event){
    const rect=canvas.getBoundingClientRect();
    return{
        x:(event.clientX-rect.left)*(canvas.width/rect.width),
        y:(event.clientY-rect.top)*(canvas.height/rect.height)
    };
}
function saveState(){
    history.push(ctx.getImageData(0,0,canvas.width,canvas.height));
    if (history.length>MAX_HISTORY){
        history.shift();
    }
    updateUndoButton();
}
function undo(){
    const previous =history.pop();
    if(previous){
        ctx.putImageData(previous, 0,0);
    }
    updateUndoButton();
}
function cleanCanvas(){
    saveState();
    ctx.clearRect(0,0, canvas.width,canvas.height);
}
function applyBrush(){
    ctx.lineWidth=settings.size;
    ctx.lineCap='round';
    ctx.lineJoin='round';
    if (settings.tool==TOOLS.ERASE){
        ctx.globalCompositeOperation='destination-out';
        ctx.strokeStyle='rgba(0, 0, 0, 1)';
    }
    else{
        ctx.globalCompositeOperation='source-over';
        ctx.strokeStyle=settings.color;
    }
}
function drawSegment(fromX,fromY,toX,toY){
    applyBrush();
    ctx.beginPath();
    ctx.moveTo(fromX,fromY);
    ctx.lineTo(toX,toY);
    ctx.stroke();
    ctx.closePath();
}
function drawDot(x,y){
    applyBrush();
    ctx.fillStyle=ctx.strokeStyle;
    ctx.beginPath();
    ctx.arc(x,y,settings.size/2,0,Math.PI*2);
    ctx.fill();
    ctx.closePath();
}
function placeStamp(x,y){
    const scale=(settings.size*2+16)/24;
    ctx.save();
    ctx.globalCompositeOperation='source-over';
    ctx.fillStyle=settings.color;
    ctx.translate(x-12*scale, y-12*scale);
    ctx.scale(scale,scale);
    ctx.fill(new Path2D(STAMPS[settings.stamp]));
    ctx.restore();
}
function initStateMachine(onStart,onDraw){
    const STATES={
        IDLE:'idle',
        DRAW:'draw'
    };
    let currentState=STATES.IDLE;
    return{
        next(action, x,y){
            switch(action){
                case 'down':
                    currentState=STATES.DRAW;
                    onStart(x,y);
                    break;
                case 'move':
                    if(currentState==STATES.DRAW){
                        onDraw(x,y);
                    }
                    break;
                case 'up':
                    currentState=STATES.IDLE;
                    prevPoint.x=null;
                    prevPoint.y=null;
                    break;
            }
        }
    };
}
const machine=initStateMachine(
    (x,y)=>{
        saveState();
        if(settings.tool==TOOLS.STAMP){
            placeStamp(x,y);
            return;
        }
        drawDot(x,y);
        prevPoint.x=x;
        prevPoint.y=y;
    },
    (x,y)=>{
        if (settings.tool==TOOLS.STAMP || prevPoint.x==null){
            return;
        }
        drawSegment(prevPoint.x,prevPoint.y,x,y);
        prevPoint.x=x;
        prevPoint.y=y;
    }
);
function setTool(tool){
    settings.tool=tool;
    Object.entries(buttons).forEach(([name,button])=>{
        button.classList.toggle('active',name==tool);
    });
    stampGroup.hidden=tool!==TOOLS.STAMP;
    
}
function updateUndoButton(){
    undoButton.disabled=history.length===0;
}
function fillStampSelect(){
    Object.keys(STAMPS).forEach((name)=>{
        const option=document.createElement('option');
        option.value=name;
        option.textContent=name;
        stampSelect.appendChild(option);
    });
}
canvas.addEventListener('pointerdown',(event)=>{
    canvas.setPointerCapture(event.pointerId);
    const {x,y}=getCanvasPoint(event);
    machine.next('down',x,y);
});
canvas.addEventListener('pointermove',(event)=>{
    const {x,y}=getCanvasPoint(event);
    machine.next('move',x,y);
});
canvas.addEventListener('pointerup',(event)=>{
    const {x,y}=getCanvasPoint(event);
    machine.next('up',x,y);
});
canvas.addEventListener('pointercancel',()=>{
    machine.next('up',0,0);
});

colorInput.addEventListener('input',()=>{
    settings.color=colorInput.value;
});
sizeInput.addEventListener('input',()=>{
    settings.size=Number(sizeInput.value);
    sizeValue.textContent=sizeInput.value;
});
buttons[TOOLS.DRAW].addEventListener('click',()=>setTool(TOOLS.DRAW));
buttons[TOOLS.ERASE].addEventListener('click',()=>setTool(TOOLS.ERASE));
buttons[TOOLS.STAMP].addEventListener('click', ()=>setTool(TOOLS.STAMP));
stampSelect.addEventListener('change',()=>{
    settings.stamp=stampSelect.value;
});
undoButton.addEventListener('click',undo);
cleanButton.addEventListener('click',cleanCanvas);
document.addEventListener('keydown',(event)=>{
    if(event.target instanceof HTMLSelectElement){
        return;
    }
    if((event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase()==="z"){
        event.preventDefault();
        undo();
        return;
    }
    if(event.ctrlKey || event.metaKey || event.altKey){
        return;
    }
    switch(event.key.toLowerCase()){
        case 'd':
            setTool(TOOLS.DRAW);
            break;
        case 'e':
            setTool(TOOLS.ERASE);
            break;
        case 's':
            setTool(TOOLS.STAMP);
            break;
        case 'c':
            cleanCanvas();
            break;
    }
});

fillStampSelect();
setTool(TOOLS.DRAW);
updateUndoButton();